// Coordinates are normalized to the canvas, with positive y pointing upward.
export function launchVelocity(dx:number,dy:number){
 const distance=Math.hypot(dx,dy),pull=Math.min(distance,.28);
 const speed=pull*5;
 return {vx:distance? -dx/distance*speed:0,vy:distance? -dy/distance*speed:0,power:pull/.28};
}
export function crossesTarget(ax:number,ay:number,bx:number,by:number,tx:number,ty:number,radius:number){
 const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;
 const t=l?Math.max(0,Math.min(1,((tx-ax)*dx+(ty-ay)*dy)/l)):0;
 return Math.hypot(ax+dx*t-tx,ay+dy*t-ty)<radius;
}
