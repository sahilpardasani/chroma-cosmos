export const blastVertex=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const blastFragment=`
varying vec2 vUv;
uniform float uProgress,uAspect,uReduced;
uniform vec3 uA,uB,uC;
void main(){
 vec2 q=vUv-.5;q.x*=uAspect;
 float r=length(q),a=atan(q.y,q.x),p=uProgress;
 float reach=p*(2.4+uAspect*.4);
 float front=exp(-pow((r-reach)*5.,2.));
 float cloud=.5+.5*sin(a*5.+r*13.-p*12.+sin(a*3.-r*7.)*2.);
 float ribbon=.5+.5*sin(a*3.-r*9.+p*5.);
 vec3 color=mix(mix(uA,uB,cloud),uC,ribbon*.65);
 float fill=(1.-smoothstep(reach-.6,reach+.2,r))*(.45+cloud*.55);
 float envelope=smoothstep(0.,.09,p)*(1.-smoothstep(.48,1.,p));
 float energy=(fill+front*.8)*envelope;
 color+=vec3(1.,.85,.7)*exp(-r*r*25.)*max(0.,1.-p*5.);
 gl_FragColor=vec4(color*1.5,energy*mix(.88,.22,uReduced));
 #include <colorspace_fragment>
}`;
