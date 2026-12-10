export type Palette = {name:string;colors:string[];swatch:string;family:string};
const colorStory=(name:string,colors:string[],family:string):Palette=>({name,colors,family,swatch:`linear-gradient(135deg,${colors.join(',')})`});
// Keep the original four positions stable for saved universes and shared rooms.
export const palettes:Palette[] = [
 colorStory('Ultraviolet',['#b2b4ff','#7546ff','#e757ce'],'Cosmic'),
 colorStory('Solar flare',['#ffe9b3','#ff8b38','#f83b6e'],'Sunset'),
 colorStory('Aurora',['#bdfff1','#23dcb7','#438aff'],'Earth'),
 colorStory('Rose nebula',['#ffe0ef','#ff61b5','#a343ed'],'Cosmic'),
 colorStory('Andromeda',['#fff2cf','#a189ff','#3f4bbc'],'Cosmic'),
 colorStory('Orion',['#fff5e5','#ef708e','#6941c9'],'Cosmic'),
 colorStory('Stardust',['#fff4e0','#bd97d9','#4a63bf'],'Cosmic'),
 colorStory('Deep space',['#b9caff','#524df3','#281966'],'Cosmic'),
 colorStory('Cosmic ocean',['#e6fcff','#4c91f5','#8b39cc'],'Cosmic'),
 colorStory('Quasar',['#f2eaff','#cb52ff','#412d9c'],'Cosmic'),
 colorStory('Golden hour',['#fff8d9','#ffc75a','#e47730'],'Sunset'),
 colorStory('Peach skies',['#fff0d6','#ffa88c','#e35888'],'Sunset'),
 colorStory('Blood orange',['#fff2b0','#ff703b','#b72d63'],'Sunset'),
 colorStory('Desert dusk',['#ffebce','#dd8d78','#695a9a'],'Sunset'),
 colorStory('Pink horizon',['#ffe9a8','#f883b1','#8956d6'],'Sunset'),
 colorStory('Ember',['#fff9b9','#ffad36','#c93e24'],'Sunset'),
 colorStory('Coral reef',['#ffe7cd','#ff857f','#cb4c9f'],'Sunset'),
 colorStory('Northern lights',['#e2ffc0','#79ef91','#19a8b7'],'Earth'),
 colorStory('Emerald',['#d5ffb6','#38d992','#167d83'],'Earth'),
 colorStory('Lagoon',['#d3ffe9','#42e6d0','#1887c6'],'Earth'),
 colorStory('Moss & gold',['#fff6af','#b7ce54','#438d68'],'Earth'),
 colorStory('Jade',['#e6ffdd','#71d7af','#348187'],'Earth'),
 colorStory('Tropical dawn',['#fff5b4','#c3df73','#32b5ab'],'Earth'),
 colorStory('Sea glass',['#efffe5','#8ad8c9','#5a9ebd'],'Earth'),
 colorStory('Electric candy',['#fff1ff','#ff46c5','#6943ff'],'Neon'),
 colorStory('Cyber lime',['#f6ffb3','#b5ff26','#12c8c8'],'Neon'),
 colorStory('Laser blue',['#e4ffff','#23caff','#3e4cff'],'Neon'),
 colorStory('Hot pink',['#ffe2fa','#ff2d9d','#d22fef'],'Neon'),
 colorStory('Acid sunset',['#fffba8','#ff9140','#ff39bc'],'Neon'),
 colorStory('Arcade',['#d3ffed','#36e2e9','#ee4cd0'],'Neon'),
 colorStory('Prism',['#fff6c2','#ff5aab','#34caff'],'Neon'),
 colorStory('Voltage',['#f0e3ff','#a83fff','#426bff'],'Neon'),
 colorStory('Glacier',['#f7ffff','#9ee5fa','#6a9bd7'],'Ice'),
 colorStory('Moonlight',['#ffffff','#cbd5ef','#7b89bc'],'Ice'),
 colorStory('Lavender fog',['#fff1ff','#d7b7ed','#8e9fd3'],'Ice'),
 colorStory('Cherry blossom',['#fff7ee','#f2b6d0','#b49cd6'],'Ice'),
 colorStory('Mint cream',['#fffde8','#b4efda','#8ebecf'],'Ice'),
 colorStory('Pearlescent',['#ffefdb','#dfbce7','#a5e1ef'],'Ice'),
 colorStory('Blue hour',['#e9edff','#92b9ee','#5b68ac'],'Ice'),
 colorStory('Silver lining',['#ffffff','#c8d5d8','#748eae'],'Ice'),
];
export const kinds=['Galaxy','Nebula','Neutron star','Pulsar','Black hole'] as const;
export type CosmicShape={name:string;inspiration:string;source:string};
export const galaxyShapes:CosmicShape[]=[
 {name:'Spiral',inspiration:'Pinwheel Galaxy',source:'https://science.nasa.gov/universe/galaxies/types/'},
 {name:'Barred spiral',inspiration:'NGC 1300',source:'https://science.nasa.gov/asset/hubble/spiral-galaxy-ngc-1300/'},
 {name:'Elliptical',inspiration:'M87',source:'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-87/'},
 {name:'Ring galaxy',inspiration:"Hoag’s Object",source:'https://science.nasa.gov/asset/hubble/ring-of-hot-blue-stars-pinwheels-around-yellow-nucleus-of-hoags-object-galaxy/'},
 {name:'Irregular',inspiration:'NGC 4449',source:'https://science.nasa.gov/asset/hubble/dwarf-galaxy-ngc-4449/'},
];
export const nebulaShapes:CosmicShape[]=[
 {name:'Cloud',inspiration:'Eagle Nebula',source:'https://science.nasa.gov/asset/webb/pillars-of-creation-nircam-image/'},
 {name:'Pillars',inspiration:'Pillars of Creation',source:'https://science.nasa.gov/asset/webb/pillars-of-creation-nircam-image/'},
 {name:'Ring nebula',inspiration:'Ring Nebula',source:'https://science.nasa.gov/asset/webb/ring-nebula-nircam-image/'},
 {name:'Butterfly',inspiration:'NGC 6302',source:'https://science.nasa.gov/asset/hubble/ngc-6302-the-butterfly-nebula/'},
];
export const shapesForKind=(kind:number):CosmicShape[]=>kind===0?galaxyShapes:kind===1?nebulaShapes:[];
export function sanitizeShape(value:unknown,kind:number){const count=shapesForKind(kind).length;return typeof value==='number'&&Number.isFinite(value)&&count?Math.max(0,Math.min(count-1,Math.round(value))):0}
export type Galaxy = { id:string; ownerId?:string; name:string; palette:number; kind:number; shape?:number; x:number; y:number; size:number; spin:number; seed:number; arms:number };
export type Artwork = { id:string; title:string; galaxies:Galaxy[]; created_at:string; thumbnail?:string; merged?:boolean };
export type Room = { id:string; code:string; host_id:string; merge_started_at:string|null };
export const makeGalaxy = (id:string, index=0):Galaxy => ({id,name:index===0?'Your galaxy':`Galaxy ${index+1}`,palette:index%palettes.length,kind:0,shape:0,x:[.02,.23,.1,-.25,.3,0][index%6],y:[.08,-.05,.25,-.28,.3,-.3][index%6],size:1,spin:.45,seed:Math.random()*1000,arms:3});
export function sanitizeGalaxy(value:unknown,id:string):Galaxy|null {
 if(!value || typeof value!=='object') return null;
 const v=value as Galaxy;
 const kind=Number.isFinite(v.kind)?Math.abs(Math.round(v.kind))%5:0;
 if(!['x','y','size','spin','seed','palette','arms'].every(k=>Number.isFinite(v[k as keyof Galaxy]))) return null;
 return {id,...(typeof v.ownerId==='string'&&v.ownerId.length<=64?{ownerId:v.ownerId}:{}),name:typeof v.name==='string'?v.name.slice(0,24):'Traveler',kind,shape:sanitizeShape(v.shape,kind),x:Math.max(-.45,Math.min(.45,v.x)),y:Math.max(-.4,Math.min(.4,v.y)),size:Math.max(.5,Math.min(1.7,v.size)),spin:Math.max(-1,Math.min(1,v.spin)),seed:Math.max(0,Math.min(10000,v.seed)),palette:Math.abs(Math.round(v.palette))%palettes.length,arms:Math.max(2,Math.min(6,Math.round(v.arms)))};
}
export function readArtworks():Artwork[]{try{return JSON.parse(localStorage.getItem('chroma-artworks')||'[]')}catch{return []}}

export const MAX_OWN_OBJECTS=8,MAX_ROOM_OBJECTS=100;
export const ownsGalaxy=(g:Galaxy,owner:string)=>(g.ownerId??g.id)===owner;
// A membership row contains a compact object collection. Older single-object rows remain readable.
export function sanitizeMember(value:unknown,owner:string):Galaxy[]{
 const envelope=value as {objects?:unknown[]}|null;
 const objects=Array.isArray(envelope?.objects)?envelope.objects.slice(0,MAX_OWN_OBJECTS):[value];
 const seen=new Set<string>();
 return objects.flatMap((item,index)=>{
  const raw=item as {id?:unknown}|null;
  const suffix=typeof raw?.id==='string'&&raw.id.startsWith(owner+':')?raw.id.slice(owner.length+1):'';
  const id=raw?.id===owner||index===0&&!suffix?owner:/^[a-zA-Z0-9-]{1,36}$/.test(suffix)?`${owner}:${suffix}`:`${owner}:slot-${index}`;
  const g=sanitizeGalaxy(item,id);if(!g||seen.has(id))return [];seen.add(id);return [{...g,ownerId:owner}];
 });
}
export function memberPayload(objects:Galaxy[],owner:string){
 const clean=sanitizeMember({objects},owner).map(({ownerId:_owner,...g})=>({...g,x:Number(g.x.toFixed(4)),y:Number(g.y.toFixed(4)),size:Number(g.size.toFixed(3)),spin:Number(g.spin.toFixed(3)),seed:Number(g.seed.toFixed(3))}));
 return {version:2,objects:clean};
}
export function visibleRoomObjects(members:Map<string,Galaxy[]>):Galaxy[]{
 const ordered=[...members.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([,gs])=>gs),visible:Galaxy[]=[];
 // Everyone keeps their first signature even when several people add extras at the same moment.
 for(let index=0;index<MAX_OWN_OBJECTS;index++)for(const objects of ordered){if(objects[index]&&visible.length<MAX_ROOM_OBJECTS)visible.push(objects[index])}
 return visible;
}
