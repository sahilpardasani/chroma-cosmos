import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Check,Palette as PaletteIcon,X} from 'lucide-react';
import {palettes} from './model';

export default function ColorPicker({value,onChange,disabled}:{value:number;onChange:(value:number)=>void;disabled:boolean}){
 const [open,setOpen]=useState(false),[family,setFamily]=useState('All');
 const trigger=useRef<HTMLButtonElement>(null),dialog=useRef<HTMLDivElement>(null);
 const palette=palettes[value]||palettes[0];
 useEffect(()=>{if(!open)return;const previous=document.activeElement as HTMLElement|null;dialog.current?.focus();
  function keys(e:KeyboardEvent){if(e.key==='Escape'){setOpen(false);return}if(e.key==='Tab'){const nodes=dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),[tabindex="0"]');if(!nodes?.length)return;const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&(document.activeElement===first||document.activeElement===dialog.current)){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}}
  document.addEventListener('keydown',keys);return()=>{document.removeEventListener('keydown',keys);previous?.focus()};
 },[open]);
 return <>
  <button ref={trigger} className="color-story-trigger" disabled={disabled} onClick={()=>setOpen(true)} aria-label="Choose from 40 color palettes" aria-haspopup="dialog">
   <span className="color-story-orb" style={{background:palette.swatch}}/><span><strong>{palette.name}</strong><small>40 color stories · Explore all</small></span><PaletteIcon size={17}/>
  </button>
  {open&&createPortal(<div className="color-picker-backdrop" onClick={()=>setOpen(false)}><div ref={dialog} tabIndex={-1} className="color-picker-dialog" role="dialog" aria-modal="true" aria-label="Choose your color story" onClick={e=>e.stopPropagation()}>
   <button className="close" aria-label="Close color palette" onClick={()=>setOpen(false)}><X size={20}/></button>
   <div className="eyebrow">A UNIVERSE OF COLOR</div><h2>Find your frequency.</h2><p>Soft as moonlight. Loud as a supernova. Make it yours.</p>
   <div className="color-story-preview" style={{background:`radial-gradient(ellipse at 25% 80%,${palette.colors[2]},transparent 65%),radial-gradient(ellipse at 75% 15%,${palette.colors[0]},transparent 70%),${palette.colors[1]}`}}><span>{palette.name}</span><div>{palette.colors.map(c=><i key={c} style={{background:c}}/>)}</div></div>
   <div className="color-filters" aria-label="Palette categories">{['All','Cosmic','Sunset','Earth','Neon','Ice'].map(f=><button key={f} aria-pressed={family===f} onClick={()=>setFamily(f)}>{f}</button>)}</div>
   <div className="color-story-grid">{palettes.map((p,i)=>family==='All'||family===p.family?<button key={p.name} aria-label={`${p.name} palette`} aria-pressed={value===i} onClick={()=>onChange(i)}><span className="color-tile" style={{background:p.swatch}}>{value===i&&<Check size={20}/>}</span><span>{p.name}</span></button>:null)}</div>
   <button className="primary full" onClick={()=>setOpen(false)}>Use {palette.name}<Check size={16}/></button>
  </div></div>,document.body)}
 </>;
}
