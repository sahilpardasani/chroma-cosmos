// Procedural interpretations of Hubble/Webb morphology and NASA's black-hole visualizations.
export const fieldVertex=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const fieldFragment=`
precision highp float;
varying vec2 vUv;
uniform float uTime,uSeed,uKind,uSpin,uArms,uIntensity,uShape;
uniform vec3 uInner,uMid,uOuter;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.;float a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=mat2(.8,-.6,.6,.8)*p*2.07+3.2;a*=.5;}return v;}
void main(){
 vec2 q=(vUv-.5)*7.;float t=uTime*uSpin*.035;
 q=mat2(cos(t),-sin(t),sin(t),cos(t))*q;
 vec3 color=vec3(0.);float alpha=0.;
 if(uKind<.5){
  vec2 p=vec2(q.x,q.y/ .62);float r=length(p),a=atan(p.y,p.x);
  float spiral=a-log(r+.12)*2.3-uSeed;
  float arm=pow(.5+.5*cos(spiral*uArms),5.);
  float grain=fbm(p*5.+uSeed),fine=fbm(p*15.+uSeed);
  float disk=exp(-r*1.1)*(1.-smoothstep(2.4,3.3,r));
  float dust=smoothstep(.42,.7,fbm(p*3.+vec2(spiral*.2)));
  float arms=arm*disk*(.35+grain*1.8);
  float core=exp(-r*r*11.);
  if(uShape>.5&&uShape<1.5){
   float bar=exp(-pow(p.y/.18,2.))*exp(-pow(p.x/1.15,4.));
   arms=arms*smoothstep(.6,1.1,r)+bar*.9;core+=bar*.24;
  }else if(uShape>1.5&&uShape<2.5){
   r=length(vec2(q.x*.8,q.y/ .62));disk=exp(-r*1.45);arms=disk*(.35+grain*.15);core=exp(-r*r*5.);dust*=.15;
  }else if(uShape>2.5&&uShape<3.5){
   float shell=exp(-pow((r-1.65)/.24,2.));arms=shell*(.5+grain);disk=shell*.55;core*=.65;dust*=.4;
  }else if(uShape>3.5){
   vec2 warp=vec2(fbm(p+uSeed),fbm(p+uSeed+15.));
   float clumps=pow(fbm(p*1.8+warp*3.+uSeed),3.)*5.;
   disk=exp(-dot(p-vec2(.3,-.15),p-vec2(.3,-.15))*.35);arms=clumps*disk;core*=.15;
  }
  // Independent light-emitting layers; extinction leaves dark dust lanes.
  vec3 transmission=exp(-dust*vec3(1.5,1.9,2.5));
  vec3 emission=uMid*arms*.95+uOuter*pow(fine,6.)*arms*1.4;
  vec3 bulge=mix(uInner,vec3(1.,.78,.48),.18)*(core*1.5+disk*.15);
  color=(emission+bulge)*transmission;
  alpha=clamp(core*.8+disk*.23+arms*.65,0.,.88);
 }else if(uKind<1.5){
  vec2 p=q*.9;float n=fbm(p*1.5+uSeed);
  vec2 warp=vec2(fbm(p*1.2+3.),fbm(p*1.2+7.));
  float cloud=fbm(p*2.2+warp*3.+uSeed);
  float envelope=exp(-dot(p,p)*.17);
  if(uShape>.5&&uShape<1.5){
   float columns=pow(.5+.5*sin(p.x*5.+warp.x*2.),6.);
   float tips=.6+sin(p.x*3.+uSeed)*.55;
   envelope=columns*exp(-pow(p.y+.55,2.)*.45)*(1.-smoothstep(tips,tips+.45,p.y));
  }else if(uShape>1.5&&uShape<2.5){
   float radius=length(vec2(p.x,p.y/.8));envelope=exp(-pow((radius-1.45)/.3,2.));
  }else if(uShape>2.5){
   float lobe=length(vec2((abs(p.x)-1.1)/1.15,p.y/(.3+abs(p.x)*.5)));
   envelope=exp(-lobe*lobe*1.7)*(1.-exp(-p.x*p.x*12.));
  }
  float veil=smoothstep(.28,.75,cloud)*envelope;
  float filaments=pow(max(0.,1.-abs(cloud-.54)*2.),9.);
  float cavity=smoothstep(.25,.6,fbm(p*2.5+warp*5.));
  float layerA=smoothstep(.25,.64,n),layerB=smoothstep(.3,.7,cloud);
  // Separate spectral-like bands retain palette identity in distinct filaments.
  color=uOuter*(1.-layerA)*.8+uMid*layerB*.9+uInner*filaments*.28;
  color*=exp(-cavity*vec3(.55,.8,1.1));
  alpha=clamp(veil*(.5+filaments*.7)*(1.-cavity*.55)*2.,0.,.82);
 }else if(uKind<3.5){
  float r=length(q),sphere=1.-smoothstep(.24,.29,r);
  float rim=exp(-abs(r-.28)*24.);
  color=uInner*(sphere*.9+rim*.35)+uMid*exp(-r*4.)*.5;
  alpha=clamp(sphere+rim*.7+exp(-r*3.)*.25,0.,1.);
  if(uKind>2.5){float a=uTime*uSpin*.6+uSeed;vec2 p=mat2(cos(a),-sin(a),sin(a),cos(a))*q;float jet=exp(-pow(p.x/(.035+abs(p.y)*.11),2.))*exp(-abs(p.y)*1.1)*smoothstep(.18,.5,abs(p.y));color+=mix(uMid,uInner,.5)*jet;alpha=max(alpha,jet*.7);}
 }else{
  float r=length(q),shadow=1.-smoothstep(.49,.53,r);
  float lens=exp(-pow((r-.59)/.035,2.));
  float diskR=length(vec2(q.x,q.y/.19));
  float disk=smoothstep(.52,.8,diskR)*exp(-max(0.,diskR-.8)*1.2)*exp(-pow(q.y/.4,2.));
  float bands=.65+.35*sin(diskR*65.+fbm(q*12.)*7.-uTime*.12);
  float upper=exp(-pow((length(vec2(q.x,q.y/.9))-.78)/.09,2.))*smoothstep(-.15,.3,q.y);
  float lower=exp(-pow((length(vec2(q.x,q.y/.65))-.7)/.04,2.))*(1.-smoothstep(-.35,.05,q.y))*.35;
  float light=(disk*bands*.75+upper*.65+lower+lens*.9)*(1.-shadow);
  color=mix(uMid,uInner,clamp(light,0.,1.))*light*(1.+q.x*.12);
  alpha=clamp(light+shadow,0.,1.);color*=1.-shadow;
 }
 alpha*=(1.-smoothstep(2.8,3.5,length(q)))*uIntensity;
 // Compress the peak equally in every channel, preserving hue ratios.
 float peak=max(color.r,max(color.g,color.b))*1.7;
 color=color*1.7/(1.+peak*.35);
 gl_FragColor=vec4(color,alpha);
 #include <colorspace_fragment>
}`;
