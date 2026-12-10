import {shapesForKind} from './model';

// Small silhouette icons keep the choices recognizable before clicking.
function Silhouette({kind,shape}:{kind:number;shape:number}){
 const paths=kind===0?[
  'M24 16c-12-11-21 0-13 10 10 13 29 4 24-9C31 6 15 8 15 18c0 7 14 9 15 2 1-5-8-8-10-2',
  'M9 14C4 26 22 35 32 27M31 26C36 14 18 5 8 13M11 17l18 6',
  'M5 20a15 10 0 1 0 30 0 15 10 0 1 0-30 0M13 20a7 5 0 1 0 14 0 7 5 0 1 0-14 0',
  'M4 20a16 13 0 1 0 32 0 16 13 0 1 0-32 0M18 20h4',
  'M8 12l8 2 4-7 6 6 8 1-4 8 3 8-10-2-6 6-4-7-7-4 5-5z',
 ]:[
  'M9 28C-1 20 10 9 16 13c0-12 18-9 17 2 12 7 2 20-7 15-4 6-15 5-17-2z',
  'M7 34l2-17 4-10 4 6-1 14M17 34l2-10 4-13 4 6-2 11M27 34l2-8 4-6 3 8',
  'M5 20a15 13 0 1 0 30 0 15 13 0 1 0-30 0M11 20a9 7 0 1 0 18 0 9 7 0 1 0-18 0',
  'M20 20C0-5-2 43 20 20 42-5 42 43 20 20M20 12v16',
 ];
 return <svg viewBox="0 0 40 40" aria-hidden="true"><path d={paths[shape]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/><circle cx="20" cy="20" r="1.6" fill="currentColor"/></svg>;
}
export default function ShapePicker({kind,value,onChange,disabled}:{kind:number;value:number;onChange:(shape:number)=>void;disabled:boolean}){
 const shapes=shapesForKind(kind);if(!shapes.length)return null;const chosen=shapes[value]||shapes[0];
 return <div className="shape-picker"><div className="field-title">Shape<span>INSPIRED BY SPACE</span></div><div className="shape-options">{shapes.map((shape,i)=><button key={shape.name} title={shape.name} aria-label={`${shape.name} shape`} aria-pressed={value===i} disabled={disabled} onClick={()=>onChange(i)}><Silhouette kind={kind} shape={i}/></button>)}</div><div className="shape-caption"><strong>{chosen.name}</strong><a href={chosen.source} target="_blank" rel="noreferrer" title={`See NASA’s ${chosen.inspiration} image`}>{chosen.inspiration} ↗</a></div></div>;
}
