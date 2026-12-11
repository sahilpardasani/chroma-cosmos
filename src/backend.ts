import {createClient,RealtimeChannel} from '@supabase/supabase-js';
import {Galaxy,Room,sanitizeMember,memberPayload,visibleRoomObjects,ownsGalaxy,MAX_OWN_OBJECTS,Artwork} from './model';
const url=import.meta.env.VITE_SUPABASE_URL,key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const supabase=url&&key?createClient(url,key,{auth:{storage:sessionStorage},global:{fetch:(input,init)=>fetch(input,{...init,signal:init?.signal?AbortSignal.any([init.signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000)})}}):null;
export function roomError(error:unknown){const e=error as {message?:string;code?:string};const message=e.message||'Could not connect. Please try again.';if(message.includes('Anonymous sign-ins are disabled'))return 'Enable and save Anonymous Sign-Ins in your CHROMA Supabase project, then try again.';if(e.code==='PGRST202'||e.code==='42P01'||message.includes('schema cache'))return 'Room setup is missing. Run supabase/setup.sql in the CHROMA project’s SQL Editor, then try again.';if(message.toLowerCase().includes('timeout')||message.includes('aborted'))return 'Connection timed out. Check your connection and try again.';return message;}
export async function authenticate(){if(!supabase)throw new Error('Multiplayer is not connected yet. Add the Supabase project settings to enable rooms.');const {data}=await supabase.auth.getSession();if(data.session)return data.session.user.id;const result=await supabase.auth.signInAnonymously();if(result.error)throw result.error;return result.data.user!.id;}
export async function enterRoom(code:string|null,galaxy:Galaxy){const uid=await authenticate();const {data,error}=await supabase!.rpc('chroma_enter_room',{p_code:code?.toUpperCase()||null,p_galaxy:memberPayload([{...galaxy,id:uid,ownerId:uid}],uid)});if(error)throw error;return {room:data as Room,uid};}
export class RoomConnection{
 channels=new Map<string,RealtimeChannel>();roomChannel:RealtimeChannel|null=null;timer:ReturnType<typeof setInterval>|null=null;sendTimer:ReturnType<typeof setTimeout>|null=null;remoteAt=new Map<string,number>();lastSend=0;lastPersist=0;lastImpact=0;disposed=false;latest:Galaxy[]=[];
 constructor(public room:Room,public uid:string,public onMembers:(g:Galaxy[])=>void,public onRoom:(r:Room)=>void,public onStatus:(s:string)=>void){}
 async start(){
  await this.refresh();if(this.disposed)return;
  this.roomChannel=supabase!.channel(`room-db:${this.room.id}`).on('postgres_changes',{event:'UPDATE',schema:'public',table:'chroma_rooms',filter:`id=eq.${this.room.id}`},event=>{this.room=event.new as Room;this.onRoom(this.room)}).subscribe(s=>{this.onStatus(s==='SUBSCRIBED'?'Live':s==='CHANNEL_ERROR'||s==='TIMED_OUT'?'Reconnecting…':'Connecting…')});
  this.timer=setInterval(()=>{void this.refresh();if(this.latest.length)void this.persist(this.latest)},5000);
 }
 members=new Map<string,Galaxy[]>();
 emit(){this.onMembers(visibleRoomObjects(this.members))}
 async refresh(){
  const {data,error}=await supabase!.from('chroma_members').select('user_id,galaxy').eq('room_id',this.room.id);if(this.disposed)return;if(error){this.onStatus('Connection interrupted');return}
  const ids=new Set<string>();for(const row of data||[]){const id=row.user_id as string;ids.add(id);const gs=sanitizeMember(row.galaxy,id);if(gs.length&&(!this.members.has(id)||(id!==this.uid&&Date.now()-(this.remoteAt.get(id)||0)>6000))){this.members.set(id,gs);if(id===this.uid)this.latest=gs;}
   if(!this.channels.has(id)){const channel=supabase!.channel(`chroma:${this.room.id}:${id}`,{config:{private:true,broadcast:{self:false}}}).on('broadcast',{event:'galaxy'},({payload})=>{const values=sanitizeMember(payload,id);if(values.length){this.remoteAt.set(id,Date.now());this.members.set(id,values);this.emit()}}).on('broadcast',{event:'resume'},()=>{if(this.room.host_id===this.uid&&this.room.merge_started_at&&Date.now()-Date.parse(this.room.merge_started_at)>=14000)void this.merge(true).catch(()=>this.onStatus('Could not start the next round'))}).on('broadcast',{event:'impact'},()=>{if(this.room.host_id===this.uid&&!this.room.merge_started_at&&Date.now()-this.lastImpact>14000){this.lastImpact=Date.now();void this.merge(false).catch(()=>this.onStatus('Collision could not sync'))}}).subscribe(s=>{if(s==='CHANNEL_ERROR'||s==='TIMED_OUT')this.onStatus('Live sync interrupted');});this.channels.set(id,channel)}
  }
  for(const [id,c]of this.channels)if(!ids.has(id)){void supabase!.removeChannel(c);this.channels.delete(id);this.members.delete(id)}this.emit();
  const {data:room}=await supabase!.from('chroma_rooms').select('*').eq('id',this.room.id).single();if(room&&!this.disposed){this.room=room;this.onRoom(room)}
 }
 update(g:Galaxy){if(!ownsGalaxy(g,this.uid))return;const objects=this.latest.length?this.latest:this.members.get(this.uid)||[];if(!objects.some(item=>item.id===g.id)&&objects.length>=MAX_OWN_OBJECTS)return;this.replace(objects.some(item=>item.id===g.id)?objects.map(item=>item.id===g.id?g:item):[...objects,g])}
 remove(id:string){const objects=this.latest.filter(g=>g.id!==id);if(objects.length&&objects.length!==this.latest.length)this.replace(objects)}
 replace(objects:Galaxy[]){this.latest=sanitizeMember({objects},this.uid);this.members.set(this.uid,this.latest);this.emit();const now=Date.now(),interval=Math.max(70,this.members.size*8);const send=()=>{this.lastSend=Date.now();this.sendTimer=null;if(!this.disposed&&this.latest.length)void this.channels.get(this.uid)?.send({type:'broadcast',event:'galaxy',payload:memberPayload(this.latest,this.uid)})};if(now-this.lastSend>interval){if(this.sendTimer)clearTimeout(this.sendTimer);send()}else if(!this.sendTimer)this.sendTimer=setTimeout(send,interval);if(now-this.lastPersist>2000){this.lastPersist=now;void this.persist(this.latest)}}
 // Serialize writes so an earlier slow update cannot overwrite a newer design.
 persistQueue:Promise<void>=Promise.resolve();
 persist(objects:Galaxy[]){const payload=memberPayload(objects,this.uid);this.persistQueue=this.persistQueue.catch(()=>{}).then(async()=>{if(this.disposed)return;const {error}=await supabase!.from('chroma_members').update({galaxy:payload,updated_at:new Date().toISOString()}).eq('room_id',this.room.id).eq('user_id',this.uid);if(error&&!this.disposed)this.onStatus('Unable to sync changes')});return this.persistQueue}
 async resume(){
  if(!this.room.merge_started_at)return;
  if(Date.now()-Date.parse(this.room.merge_started_at)<14000)throw new Error('Wait for the collision to finish.');
  if(this.room.host_id===this.uid){await this.merge(true);return}
  const result=await this.channels.get(this.uid)?.send({type:'broadcast',event:'resume',payload:{}});
  if(result!=='ok')throw new Error('Could not start the next round. Keep the host’s room open and try again.');
  const deadline=Date.now()+8000;
  while(!this.disposed&&Date.now()<deadline){await new Promise(resolve=>setTimeout(resolve,250));if(!this.room.merge_started_at)return}
  throw new Error('The host is not responding. Ask them to keep this room open, then try Add again.');
 }
 async impact(){if(this.room.host_id===this.uid)return this.merge(false);const result=await this.channels.get(this.uid)?.send({type:'broadcast',event:'impact',payload:{}});if(result!=='ok')throw new Error('Collision could not sync. Keep the host’s room open and try again.')}
 async merge(reset=false){const {data,error}=await supabase!.rpc('chroma_merge',{p_room:this.room.id,p_reset:reset});if(error)throw error;this.room=data;this.onRoom(data)}
 async close(){this.disposed=true;if(this.timer)clearInterval(this.timer);if(this.sendTimer)clearTimeout(this.sendTimer);for(const c of this.channels.values())void supabase!.removeChannel(c);if(this.roomChannel)void supabase!.removeChannel(this.roomChannel);await supabase!.rpc('chroma_leave_room',{p_room:this.room.id})}
}
export async function saveCloud(art:Artwork){const uid=await authenticate();const {error}=await supabase!.from('chroma_artworks').insert({id:art.id,owner_id:uid,title:art.title,galaxies:art.galaxies,merged:art.merged});if(error)throw error;return `${location.origin}/?art=${art.id}`}
export async function loadCloud(id:string){await authenticate();const {data,error}=await supabase!.from('chroma_artworks').select('*').eq('id',id).single();if(error)throw error;return data as Artwork}
