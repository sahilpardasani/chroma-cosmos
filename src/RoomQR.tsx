import {useMemo,useState} from 'react';
import {toQR} from 'toqr';
import {X,Copy} from 'lucide-react';
export default function RoomQR({code}:{code?:string}){
 const [open,setOpen]=useState(false),[copied,setCopied]=useState(false);
 const url=`${location.origin}/${code?`?room=${encodeURIComponent(code)}`:''}`;
 const local=['localhost','127.0.0.1','::1','[::1]'].includes(location.hostname);
 const qr=useMemo(()=>{const cells=toQR(url),size=Math.sqrt(cells.length);let d='';cells.forEach((v,i)=>{if(v)d+=`M${i%size+4},${Math.floor(i/size)+4}h1v1h-1z`});return {d,size:size+8}},[url]);
 const graphic=<svg viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges" role="img" aria-label={code?'Scan to join this room':'Scan to open Chroma'}><rect width={qr.size} height={qr.size} fill="white"/><path d={qr.d} fill="black"/></svg>;
 return <><button className="room-qr-mini" aria-label="Show join QR code" onClick={()=>setOpen(true)}>{graphic}<span>SCAN<br/>{code?'TO JOIN':'TO OPEN'}</span></button>{open&&<div className="modal-backdrop" onClick={()=>setOpen(false)}><section className="modal qr-modal" role="dialog" aria-modal="true" aria-label="Scan to join Chroma" onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key==='Escape')setOpen(false)}}><button autoFocus className="close" aria-label="Close QR code" onClick={()=>setOpen(false)}><X size={20}/></button><div className="eyebrow">BRING YOUR COLORS</div><h2>{code?'Scan. Join. Collide.':'Open your universe.'}</h2><div className="room-qr-large">{graphic}</div>{code&&<div className="qr-code-label">ROOM {code}</div>}<p>{local?'This is a local preview. Open the deployed Render site to get a QR code that phones can use.':code?'Point your phone camera here to join this shared universe.':'Scan to open Chroma. Create a shared room to bring everyone together.'}</p><button className="primary full" onClick={()=>{void navigator.clipboard.writeText(url).then(()=>setCopied(true)).catch(()=>setCopied(false))}}><Copy size={16}/>{copied?'Copied':'Copy link'}</button></section></div>}</>;
}
