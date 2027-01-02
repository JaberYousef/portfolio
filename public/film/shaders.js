'use strict';
// ORBIT film shaders. World units are metres, +y up, sea level at y=0. The atmosphere works in kilometres.
const GLSL_HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;precision highp sampler2DShadow;precision highp samplerCube;
#define PI 3.14159265
#define sat(x) clamp(x,0.,1.)
uniform vec3 sun;uniform vec3 camPos;uniform float time;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float h11(float n){return fract(sin(n*127.1)*43758.5453);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 vdisk(int i,float n,float a){float r=sqrt((float(i)+.5)/n),t=float(i)*2.39996323+a;return r*vec2(cos(t),sin(t));}
float hg(float c,float g){float k=1.+g*g-2.*g*c;return (1.-g*g)/(4.*PI*k*sqrt(k));}
`;
// ---------------------------------------------------------------- atmosphere
const GLSL_ATMOS=`
const float RG=6371.,RT=6471.;const vec3 SUNLIGHT=vec3(12.4,12.,11.4);
uniform sampler2D lutT,lutM;uniform float haze;
void medium(float h,out vec3 sR,out float sM,out vec3 ext){
 h=max(h,0.);sR=vec3(5.802e-3,13.558e-3,33.1e-3)*exp(-h/8.);sM=3.996e-3*haze*exp(-h/1.2);
 ext=sR+sM*1.11+vec3(.650e-3,1.881e-3,.085e-3)*max(0.,1.-abs(h-25.)/15.);
}
vec2 lutTuv(float r,float mu){float H=sqrt(RT*RT-RG*RG),rho=sqrt(max(0.,r*r-RG*RG)),d=max(0.,-r*mu+sqrt(max(0.,r*r*(mu*mu-1.)+RT*RT)));float a=RT-r,b=rho+H;return vec2((d-a)/(b-a),rho/H);}
vec3 transTo(float r,float mu){float hz=-sqrt(max(0.,1.-(RG/r)*(RG/r)));return texture(lutT,lutTuv(min(r,RT),mu)).rgb*smoothstep(-.0065,.0045,mu-hz);}
vec2 sph(vec3 o,vec3 d,float R){float b=dot(o,d),c=dot(o,o)-R*R,q=b*b-c;if(q<0.)return vec2(-1.,-2.);q=sqrt(q);return vec2(-b-q,-b+q);}
vec3 scatter(vec3 o,vec3 d,float t0,float t1,int n,out vec3 T){
 T=vec3(1.);vec3 L=vec3(0.);float c=dot(d,sun),pR=3./(16.*PI)*(1.+c*c),pM=mix(hg(c,.8),hg(c,.35),.12),dt=(t1-t0)/float(n);
 for(int i=0;i<n;i++){
  vec3 p=o+d*(t0+(float(i)+.5)*dt);float r=length(p),mu=dot(p,sun)/r;vec3 sR,e;float sM;medium(r-RG,sR,sM,e);
  vec3 Ts=transTo(r,mu),ms=texture(lutM,vec2(mu*.5+.5,sat((r-RG)/(RT-RG)))).rgb;
  vec3 s=(sR*pR+sM*pM)*Ts+(sR+sM)*ms;vec3 st=exp(-e*dt);L+=T*(s-s*st)/max(e,vec3(1e-7));T*=st;
 }return L*SUNLIGHT;
}`;
const GLSL_SKY=`
uniform sampler2D lutS;uniform float skyHz;
// Sky-view table: azimuth from the sun, elevation concentrated at the horizon.
vec2 skyUV(vec3 d){float e=asin(clamp(d.y,-1.,1.))-skyHz;vec2 a=normalize(d.xz+1e-6),s=normalize(sun.xz);float u=acos(clamp(dot(a,s),-1.,1.))/PI;return vec2(sqrt(u),.5+.5*sign(e)*sqrt(min(1.,abs(e)/(PI*.5+(e>0.?-skyHz:skyHz)))));}
vec3 sky(vec3 d){float lo=sin(skyHz)+.0045;if(d.y<lo)d=normalize(vec3(d.x,lo*length(d.xz)/sqrt(max(1e-4,1.-lo*lo)),d.z));return texture(lutS,skyUV(d)).rgb;}
vec3 sunDisk(vec3 d,vec3 T){float c=dot(d,sun);return T*SUNLIGHT*(smoothstep(.99995,.99998,c)*900.+pow(max(c,0.),2600.)*3.5);}
`;
globalThis.FULL_VERT=GLSL_HEAD+`out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,.9999999,1.);}`;
const RAY=`uniform mat4 invVP;vec3 ray(vec2 uv){vec4 a=invVP*vec4(uv*2.-1.,1.,1.);return normalize(a.xyz/a.w);}`;
const SH={};
SH.lutT=GLSL_HEAD+GLSL_ATMOS+`in vec2 uv;out vec4 o;void main(){
 float H=sqrt(RT*RT-RG*RG),rho=H*uv.y,r=sqrt(rho*rho+RG*RG),a=RT-r,b=rho+H,d=a+uv.x*(b-a);float mu=d<1e-4?1.:clamp((H*H-rho*rho-d*d)/(2.*r*d),-1.,1.);
 vec3 od=vec3(0.);for(int i=0;i<60;i++){float t=(float(i)+.5)/60.*d;float q=sqrt(r*r+t*t+2.*r*mu*t);vec3 sR,e;float sM;medium(q-RG,sR,sM,e);od+=e*d/60.;}o=vec4(exp(-od),1.);}`;
SH.lutM=GLSL_HEAD+GLSL_ATMOS+`in vec2 uv;out vec4 o;void main(){
 float mu=uv.x*2.-1.,r=RG+.01+uv.y*(RT-RG-.02);vec3 p=vec3(0.,r,0.),s=vec3(sqrt(max(0.,1.-mu*mu)),mu,0.),L=vec3(0.),F=vec3(0.);
 for(int k=0;k<48;k++){float z=1.-2.*(float(k)+.5)/48.,a=float(k)*2.39996,q=sqrt(1.-z*z);vec3 d=vec3(q*cos(a),z,q*sin(a));vec2 g=sph(p,d,RG),t=sph(p,d,RT);bool hit=g.x>0.;float D=hit?g.x:t.y,dt=D/18.;vec3 T=vec3(1.);
  for(int i=0;i<18;i++){vec3 x=p+d*(float(i)+.5)*dt;float R=length(x);vec3 sR,e;float sM;medium(R-RG,sR,sM,e);vec3 st=exp(-e*dt),Ts=transTo(R,dot(x,s)/R);vec3 sc=sR+sM;L+=T*(sc-sc*st)/max(e,1e-7)*Ts/(4.*PI);F+=T*(sc-sc*st)/max(e,1e-7);T*=st;}
  if(hit){vec3 x=p+d*D;float R=length(x),m=dot(x,s)/R;L+=T*transTo(R,m)*max(m,0.)*.25/PI;}}
 L/=48.;F/=48.;o=vec4(L/(1.-F*.98),1.);}`;
SH.lutS=GLSL_HEAD+GLSL_ATMOS+`in vec2 uv;out vec4 o;uniform float camKm,skyHz;void main(){
 float az=uv.x*uv.x*PI,w=uv.y*2.-1.,e=skyHz+sign(w)*w*w*(PI*.5+(w>0.?-skyHz:skyHz));vec2 s=normalize(sun.xz);vec2 h=vec2(s.x*cos(az)-s.y*sin(az),s.x*sin(az)+s.y*cos(az));
 vec3 d=vec3(h.x*cos(e),sin(e),h.y*cos(e)),p=vec3(0.,RG+max(camKm,.002),0.);vec2 g=sph(p,d,RG),t=sph(p,d,RT);float a=max(t.x,0.),b=g.x>0.?g.x:t.y;vec3 T;vec3 L=b>a?scatter(p,d,a,b,36,T):vec3(0.);
 if(g.x>0.&&b>a){vec3 x=normalize(p+d*b);float m=dot(x,sun);L+=T*SUNLIGHT*transTo(RG+.01,m)*max(m,0.)*vec3(.05,.07,.09)/PI;}
 o=vec4(L,1.);}`;
// ---------------------------------------------------------------- noise volumes
SH.noise=GLSL_HEAD+`in vec2 uv;out vec4 o;uniform float slice;uniform int kind;
vec3 h33(vec3 p,float n){p=mod(p,n);p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float worley(vec3 p,float n){p*=n;vec3 i=floor(p),f=p-i;float d=9.;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 g=vec3(a,b,c),r=g+h33(i+g,n)-f;d=min(d,dot(r,r));}return 1.-sqrt(min(d,1.));}
float grad(vec3 p,float n){p*=n;vec3 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
 #define G(a,b,c) dot(h33(i+vec3(a,b,c),n)*2.-1.,f-vec3(a,b,c))
 return mix(mix(mix(G(0,0,0),G(1,0,0),u.x),mix(G(0,1,0),G(1,1,0),u.x),u.y),mix(mix(G(0,0,1),G(1,0,1),u.x),mix(G(0,1,1),G(1,1,1),u.x),u.y),u.z);}
void main(){vec3 p=vec3(uv,slice);
 if(kind==0){float f=0.,a=.5,n=4.;for(int i=0;i<5;i++){f+=a*grad(p,n);n*=2.;a*=.5;}f=sat(f*.9+.5);
  float w=worley(p,4.)*.625+worley(p,8.)*.25+worley(p,16.)*.125,w2=worley(p,8.)*.625+worley(p,16.)*.25+worley(p,32.)*.125;
  o=vec4(sat((f-(w-1.)*-1.*.0)*.0+mix(w,1.,.0)*.55+f*.45),w,w2,f);}
 else{float a=worley(p,3.)*.6+worley(p,6.)*.27+worley(p,12.)*.13,b=worley(p,6.)*.6+worley(p,12.)*.4;o=vec4(a,b,grad(p,8.)*.5+.5,1.);}}`;
SH.weather=GLSL_HEAD+`in vec2 uv;out vec4 o;uniform sampler3D vol;void main(){
 float a=texture(vol,vec3(uv,.13)).a,b=texture(vol,vec3(uv*2.,.41)).a,c=texture(vol,vec3(uv*3.,.77)).g,d=texture(vol,vec3(uv*7.,.27)).g;
 o=vec4(sat((a*.6+b*.4-.5)*2.4+.5),sat(c*.7+d*.5),sat((b-.5)*2.5+.5),sat((texture(vol,vec3(uv*vec2(2.,9.),.6)).a-.5)*2.2+.5));}`;
// ---------------------------------------------------------------- volumetric cloud
const GLSL_CLOUD=`
uniform sampler3D vol,vol2;uniform sampler2D weather;uniform vec4 cloud;/*base,top,coverage,density*/uniform vec4 cloud2;/*offset xz, scale, tops*/
float cloudH(vec3 p){return (p.y+dot(p.xz-camPos.xz,p.xz-camPos.xz)/12742000.-cloud.x)/(cloud.y-cloud.x);}
float dens(vec3 p,bool fine){
 float h=cloudH(p);if(h<=0.||h>=1.)return 0.;vec2 q=p.xz+cloud2.xy;
 vec3 w=texture(weather,q/26000.).rgb,w2=texture(weather,q/7100.+.37).rgb;
 float cov=sat(cloud.z+(w.r-.5)*.55+(w2.r-.5)*.30),top=mix(cloud2.w,1.,sat(w2.g*1.3-.25)*sat(w.b*.8+.35));
 float prof=smoothstep(0.,.10,h)*smoothstep(top,top*.45,h);
 vec3 s=vec3(q.x,p.y*1.25,q.y)*cloud2.z;float b=texture(vol,s/2100.).r;
 float d=sat((b*(.45+.55*prof)+prof*.32-(1.-cov)*.95-.18)*2.1)*prof;
 if(d<=0.)return 0.;
 if(fine){vec3 e=texture(vol2,s/330.+vec3(0.,time*.002,0.)).rgb;float er=mix(e.r,1.-e.r,sat(h*3.))*.50+e.g*.20;d=sat((d-er*(1.-d*.75))/(1.-er*.62));}
 return d*cloud.w;
}
vec3 cloudLight(vec3 p,float d,float c,vec3 Ts,vec3 amb,vec3 grd){
 float od=0.,st=38.,x=0.;for(int i=0;i<6;i++){x+=st;od+=dens(p+sun*x,i<2)*st;st*=1.75;}
 float h=sat(cloudH(p));vec3 L=vec3(0.);float a=1.,b=1.,g=1.;
 for(int i=0;i<3;i++){L+=b*(mix(hg(c,.80*g),hg(c,-.25*g),.35))*exp(-od*a);a*=.30;b*=.42;g*=.55;}
 float powder=mix(1.,1.-exp(-d*260.),.55*sat(.5-.5*c));
 return Ts*SUNLIGHT*L*powder*2.5+mix(grd*.6,amb,smoothstep(-.1,.75,h))*(.30+.50*h)*exp(-od*.05);
}
// Returns in-scattered light and transmittance; outD is a transmittance-weighted distance.
vec4 clouds(vec3 o,vec3 d,float tmax,int steps,float jit,vec3 Ts,vec3 amb,vec3 grd,out float outD){
 outD=tmax;float a=(cloud.x-o.y)/d.y,b=(cloud.y-o.y)/d.y;float t0=max(0.,min(a,b)),t1=max(a,b);
 if(o.y>cloud.x&&o.y<cloud.y){t0=0.;t1=d.y>0.?b:a;}
 if(abs(d.y)<.0005||t1<0.){if(o.y>cloud.x&&o.y<cloud.y){t0=0.;t1=60000.;}else return vec4(0.,0.,0.,1.);}
 t1=min(min(t1,t0+52000.),tmax);if(t1<=t0)return vec4(0.,0.,0.,1.);
 float c=dot(d,sun),T=1.,t=t0,wd=0.,ws=0.;vec3 L=vec3(0.);float len=t1-t0,k=pow(1.+len/70.,1./float(steps));float st=max(16.,70.*(k-1.));bool lin=len<float(steps)*45.;if(lin){st=len/float(steps);k=1.;}
 t+=st*jit;
 for(int i=0;i<steps;i++){if(t>t1||T<.01)break;vec3 p=o+d*t;float e=dens(p,t<9000.);
  if(e>0.){vec3 s=cloudLight(p,e,c,Ts,amb,grd);float q=exp(-e*st);L+=T*s*(1.-q);wd+=T*(1.-q)*t;ws+=T*(1.-q);T*=q;}
  t+=st;st*=k;}
 if(ws>0.)outD=wd/ws;return vec4(L,T<.012?0.:T);
}`;
SH.pano=GLSL_HEAD+GLSL_ATMOS+GLSL_SKY+GLSL_CLOUD+`in vec2 uv;out vec4 o;uniform vec3 amb,grd,sunT;
void main(){float az=uv.x*2.*PI,w=uv.y,e=-.06+w*w*(PI*.5+.06);vec3 d=vec3(cos(az)*cos(e),sin(e),sin(az)*cos(e));vec3 s=sky(d);float cd;
 vec4 c=d.y>.004?clouds(camPos,d,1e6,72,ign(gl_FragCoord.xy),sunT,amb,grd,cd):vec4(0.,0.,0.,1.);
 float f=1.-exp(-cd/21000.);vec3 L=mix(c.rgb,s*(1.-c.a),f*.85);
 float fade=smoothstep(.004,.05,d.y);L*=fade;float T=mix(1.,c.a,fade);
 // high ice cloud
 vec2 q=d.xz/max(d.y,.04)*9000.;float ci=texture(weather,q/52000.*mat2(.8,.6,-.6,.8)).a*texture(weather,q/9000.).r;ci=smoothstep(.22,.75,ci)*smoothstep(.03,.25,d.y)*.42;
 vec3 cc=sunT*SUNLIGHT*(.035+.20*hg(dot(d,sun),.72))+amb*.5;s=mix(s,cc,ci);
 o=vec4(s*T+L,T*(1.-ci));}`;
const GLSL_PANO=`uniform sampler2D panoMap;uniform float usePano;
vec4 panoTex(vec3 d,float lod){float e=asin(clamp(max(d.y,.001),-1.,1.));return textureLod(panoMap,vec2(atan(d.z,d.x)/(2.*PI),sqrt(sat((e+.06)/(PI*.5+.06)))),lod);}
vec3 skyFull(vec3 d,float lod){return usePano>.5?panoTex(d,lod).rgb:sky(d);}`;
SH.volume=GLSL_HEAD+GLSL_ATMOS+GLSL_SKY+GLSL_CLOUD+RAY+`in vec2 uv;layout(location=0) out vec4 o;layout(location=1) out vec4 o2;uniform sampler2D depthMap;uniform vec3 amb,grd,sunT;uniform vec2 near_;uniform int steps;uniform float whiteout,farFog;uniform vec3 camFwd;
void main(){vec3 d=ray(uv);float z=texture(depthMap,uv).r;float lin=z>=.9999999?1e6:near_.x*near_.y/(near_.y-z*(near_.y-near_.x));float tm=lin>=9e5?1e6:lin/max(dot(d,camFwd),.05);
 float cd;vec4 c=clouds(camPos,d,tm,steps,ign(gl_FragCoord.xy),sunT,amb,grd,cd);
 float f=1.-exp(-cd/farFog);vec3 L=mix(c.rgb,sky(vec3(d.x,max(d.y,.0),d.z))*(1.-c.a),f*step(c.a,.9999));o=vec4(L,c.a);o2=vec4(min(cd,6e4),0.,0.,1.);}`;
// ---------------------------------------------------------------- Earth from space
SH.planet=GLSL_HEAD+GLSL_ATMOS+RAY+`in vec2 uv;layout(location=0) out vec4 o;uniform float camKm,nightGain,starGain,relief,limbGain,halo;uniform mat3 geo;uniform sampler2D dayMap,nightMap,cloudMap;uniform sampler3D vol,vol2;
vec2 ll(vec3 n){return vec2(atan(n.z,n.x)/(2.*PI)+.5,acos(clamp(n.y,-1.,1.))/PI);}
vec2 grd2(vec2 a,vec2 b){vec2 d=b-a;d.x-=round(d.x);return d;}
float cl(vec3 n,float det){vec2 u=ll(n);vec3 w=(texture(vol,n*9.).rgb-.5);u+=w.xy*.0011;float c=textureLod(cloudMap,u,0.).r;
 float a=texture(vol,n*37.).r,b=texture(vol,n*131.).r,e=texture(vol2,n*330.).r;float t=(a-.52)*.75+(b-.52)*.60*det+(e-.45)*.42*det;return sat((c*1.35+t*(.25+c)*1.15-.20)*1.3);}
void main(){vec3 d=ray(uv),p=vec3(0.,RG+camKm,0.);vec2 g=sph(p,d,RG),t=sph(p,d,RT);float a=max(t.x,0.);vec3 L=vec3(0.),T=vec3(1.);bool hit=g.x>0.;
 if(t.y>0.&&t.y>t.x){float b=hit?g.x:t.y;L=scatter(p,d,a,b,hit?22:40,T);if(!hit)L*=limbGain;}
 if(hit){
  vec3 n=normalize(p+d*g.x),G=geo*n;vec2 u=ll(G),dx=grd2(ll(geo*normalize(n+dFdx(n))),u),dy=grd2(ll(geo*normalize(n+dFdy(n))),u);
  dx=vec2(length(vec2(dFdx(n.x),length(dFdx(n.yz))))*.159);dy=vec2(length(vec2(dFdy(n.x),length(dFdy(n.yz))))*.159);
  vec3 day=pow(textureGrad(dayMap,u,dx,dy).rgb,vec3(2.2));float water=smoothstep(.004,.030,day.b-day.r*1.05)*smoothstep(.16,.05,day.r);
  float mu=dot(n,sun);vec3 Ts=transTo(RG+.02,mu)*SUNLIGHT;
  float det=smoothstep(9000.,1500.,g.x);float c=cl(G,det);vec3 S=geo*sun;
  // cloud relief at grazing light, shadow on the ground beneath
  vec3 tan_=normalize(S-G*dot(S,G));float k=.0022;float c1=cl(normalize(G+tan_*k),det),c2=cl(normalize(G+tan_*k*2.6),det);float rel=(c-c1)*1.15+(c-c2)*.55;float low=smoothstep(.55,.05,mu);
  float shade=sat(1.+rel*relief*(.35+1.3*low));float sh=1.-.75*sat(c1*.8+c2*.4);
  vec3 amb=texture(lutM,vec2(mu*.5+.5,.02)).rgb*SUNLIGHT*PI*1.3;
  vec3 alb=mix(day*1.25,vec3(.006,.014,.030),water);vec3 surf=alb/PI*(Ts*max(mu,0.)*sh+amb);
  vec3 h=normalize(sun-d);float nh=max(dot(n,h),0.);surf+=water*Ts*sh*pow(nh,420.)*22.*(.02+.98*pow(1.-max(dot(-d,h),0.),5.))+water*Ts*sh*pow(nh,60.)*.35*(.02+.98*pow(1.-max(dot(-d,h),0.),5.));
  float wr=.18;vec3 cs=vec3(.80)/PI*(Ts*max(mu*(1.-wr)+wr*.45,0.)*smoothstep(-.10,.03,mu)*shade+amb);
  vec3 col=mix(surf,cs,smoothstep(.03,.62,c));
  vec3 nt=pow(textureGrad(nightMap,u,dx,dy).rgb,vec3(2.2));float lm=max(0.,dot(nt,vec3(.35,.45,.2))-.012);float gr=.55+1.1*texture(vol2,G*900.).r*texture(vol,G*260.).r*2.;
  col+=vec3(1.,.62,.27)*lm*gr*nightGain*smoothstep(.02,-.10,mu)*(1.-.88*smoothstep(.05,.6,c));
  {float nm=max(0.,dot(n,normalize(vec3(-.35,.9,-.25))));col+=(mix(vec3(.02,.035,.06)*(1.-water*.6),vec3(.42,.52,.70)*(.35+.65*shade),smoothstep(.03,.62,c)))*nm*.034*nightGain*smoothstep(.06,-.10,mu);}
  L+=T*col;
 }else{
  float c=dot(d,sun);L+=T*SUNLIGHT*(smoothstep(.999985,.999991,c)*2600.);
  vec3 q=d*210.,id=floor(q);float s=0.;for(int i=0;i<2;i++){vec3 z=q*(1.+float(i)*.83);id=floor(z);vec3 f=fract(z)-.5;float r=h21(id.xy+id.z*17.3);vec3 of=(vec3(h11(r*91.),h11(r*37.),h11(r*13.))-.5)*.6;float m=pow(h11(r*271.),14.);s+=m*smoothstep(.11,.0,length(f-of))*step(.86,r);}
  L+=vec3(.92,.96,1.)*s*starGain*T;
 }
 if(halo>0.){float b=length(p-d*dot(p,d))-RG,k=55.*halo;if(dot(p,d)<0.){vec3 g=vec3(1.,.34,.10)*exp(-pow((b-.15*k)/(.30*k),2.))*1.5+vec3(.62,.80,1.)*exp(-pow((b-.75*k)/(.62*k),2.))*1.25+vec3(.12,.30,1.)*exp(-max(b,0.)/(2.2*k))*.42*step(0.,b);g*=smoothstep(-.7*k,.1*k,b);vec3 q=normalize(p-d*dot(p,d));L+=g*(.75+.55*dot(q,normalize(vec3(.35,.0,.7))))*SUNLIGHT*.16;}}
 o=vec4(min(L,vec3(900.)),0.);}`;
SH.back=GLSL_HEAD+GLSL_ATMOS+GLSL_SKY+GLSL_PANO+RAY+`in vec2 uv;layout(location=0) out vec4 o;uniform vec3 sunT,grdCol;uniform float diskGain,grdOn;void main(){vec3 d=ray(uv);vec3 c;float T=1.;if(usePano>.5){vec4 p=panoTex(d,0.);c=p.rgb;T=p.a;}else c=sky(d);if(grdOn>0.)c=mix(c,grdCol,smoothstep(.01,-.05,d.y)*grdOn);c+=sunDisk(d,sunT)*T*T*diskGain;o=vec4(min(c,vec3(900.)),0.);}`;
// ---------------------------------------------------------------- distance media
const GLSL_FOG=`
uniform int medium_;uniform vec3 waterCol,waterExt,sunT;uniform float airHaze;
vec3 waterGlow(vec3 d,float y){float dep=max(0.,-y);float up=.5+.5*d.y;return waterCol*exp(-dep*vec3(.060,.030,.024))*(.10+1.35*up*up*up+2.4*pow(max(0.,dot(d,normalize(vec3(sun.x,sun.y+1.1,sun.z)))),7.));}
vec3 fogged(vec3 c,vec3 rel,out float keep){
 float D=length(rel);vec3 d=rel/max(D,1e-4);
 if(medium_==2){vec3 T=exp(-waterExt*D);keep=T.g;return c*T+waterGlow(d,camPos.y)*(1.-T);}
 float y0=camPos.y,y1=y0+rel.y,hs=1500.;float a=abs(rel.y)<1.?exp(-max(y0,0.)/hs):(exp(-max(y0,0.)/hs)-exp(-max(y1,0.)/hs))*hs/rel.y;a=max(a,0.);
 vec3 ext=(vec3(5.8e-6,13.6e-6,33.e-6)*1.15+vec3(3.0e-5)*airHaze)*a*D;vec3 T=exp(-ext);keep=T.g;
 vec3 in_=sky(normalize(vec3(d.x,max(d.y,.015),d.z)));return c*T+in_*(1.-T);}
`;
SH.backW=GLSL_HEAD+GLSL_ATMOS+GLSL_SKY+GLSL_FOG+RAY+`in vec2 uv;layout(location=0) out vec4 o;void main(){vec3 d=ray(uv);o=vec4(waterGlow(d,camPos.y),0.);}`;
// ---------------------------------------------------------------- ocean
const WN=44;
SH.waves=GLSL_HEAD+`in vec2 uv;layout(location=0) out vec4 o;layout(location=1) out vec4 o2;uniform vec4 wv[${WN}];uniform vec2 wp[${WN}];uniform float chop;
void main(){float dx=0.,dz=0.,y=0.,sx=0.,sz=0.,jx=0.,jz=0.,jc=0.;for(int i=0;i<${WN};i++){vec4 w=wv[i];/*nx,nz,amp,phase*/float th=6.2831853*(w.x*uv.x+w.y*uv.y)+w.w,s=sin(th),c=cos(th);vec2 k=wp[i].x*normalize(w.xy);float K=wp[i].x;y+=w.z*c;vec2 n=normalize(w.xy);dx-=n.x*w.z*s*chop;dz-=n.y*w.z*s*chop;sx-=k.x*w.z*s;sz-=k.y*w.z*s;jx-=chop*n.x*n.x*K*w.z*c;jz-=chop*n.y*n.y*K*w.z*c;jc-=chop*n.x*n.y*K*w.z*c;}
 o=vec4(dx,y,dz,0.);o2=vec4(sx,sz,(1.+jx)*(1.+jz)-jc*jc,sx*sx+sz*sz);}`;
const GLSL_WAVE=`uniform sampler2D disp0,disp1,disp2,slope0,slope1,slope2;uniform vec3 tile;uniform vec4 ship;/*x,z,dirx,dirz*/uniform vec4 ship2;/*len,beam,speed,on*/
vec3 waveDisp(vec2 p,float sp){return textureLod(disp0,p/tile.x,log2(max(1.,sp*256./tile.x))).xyz+textureLod(disp1,p/tile.y,log2(max(1.,sp*256./tile.y))).xyz*smoothstep(1500.,300.,sp*200.)+textureLod(disp2,p/tile.z,log2(max(1.,sp*256./tile.z))).xyz*smoothstep(.6,.05,sp);}
// Ship frame: s forward from amidships, t to starboard.
vec2 shipST(vec2 p){vec2 r=p-ship.xy;return vec2(dot(r,ship.zw),dot(r,vec2(-ship.w,ship.z)));}
float wakeH(vec2 p){if(ship2.w<.5)return 0.;vec2 q=shipST(p);float L=ship2.x,b=L*.45-q.x;if(b<-6.||b>420.)return 0.;float at=abs(q.y),h=0.;
 float arm=1.1+b*.30;float w=.55+b*.045;h+=.62*exp(-pow((at-arm)/w,2.))*exp(-b*.020)*smoothstep(-.6,2.2,b);h-=.40*exp(-pow((at-arm-w*1.9)/w,2.))*exp(-b*.022)*smoothstep(0.,4.,b);
 float s=b-L*.92;if(s>0.){h+=.55*exp(-pow(q.y/(1.5+s*.06),2.))*exp(-pow((s-5.)/4.,2.));h-=.55*exp(-pow(q.y/1.7,2.))*exp(-s*.8);float k=9.81/(ship2.z*ship2.z);h+=.22*cos(s*k*1.6-at*k*1.2)*exp(-pow(at/(3.+s*.33),4.))*exp(-s*.012)*smoothstep(4.,18.,s);}
 return h;}
`;
SH.oceanV=GLSL_HEAD+GLSL_WAVE+`uniform mat4 VP;uniform vec2 gridDir;uniform float flatten_;out vec3 rel;out vec2 xz;out float hgt;
uniform float gridSpan;void main(){int id=gl_VertexID;const int A=640,R=420;int a=id%(A+1),r=id/(A+1);
 float f=float(r)/float(R),hgtc=max(abs(camPos.y),.6);float R0=.25,rad=R0*exp(f*log(9.0e4/R0));float th=(float(a)/float(A)-.5)*gridSpan;float g=atan(gridDir.y,gridDir.x)+th;vec2 dir=vec2(cos(g),sin(g));vec2 p=camPos.xz+dir*rad;
 float sp=max(rad*log(9.0e4/R0)/float(R),rad*gridSpan/float(A));vec3 d=waveDisp(p,sp)*(1.-smoothstep(3000.,14000.,rad));xz=p;d.y+=wakeH(p);d*=flatten_;hgt=d.y;
 vec3 w=vec3(p.x+d.x,d.y-rad*rad/12742000.,p.y+d.z);rel=w-camPos;gl_Position=VP*vec4(rel,1.);}`;
SH.oceanF=GLSL_HEAD+GLSL_ATMOS+GLSL_SKY+GLSL_PANO+GLSL_WAVE+GLSL_FOG+`in vec3 rel;in vec2 xz;in float hgt;layout(location=0) out vec4 o;uniform sampler2D grain;uniform sampler3D vol;uniform float under,foamGain;uniform vec3 amb;uniform sampler2DShadow shade;uniform mat4 sunMat;uniform float shadeOn;uniform vec4 pulse;
float fbm2(vec2 p){return texture(grain,p).r*.5+texture(grain,p*2.31+.3).r*.3+texture(grain,p*5.7+.7).g*.2;}
void main(){float D=length(rel);vec3 v=-rel/D;float px=D*.0011/max(abs(v.y),.06);
 vec4 a=texture(slope0,xz/tile.x),b=texture(slope1,xz/tile.y),c=texture(slope2,xz/tile.z);
 float f0=1.-smoothstep(9000.,30000.,D);vec2 s=a.xy*f0+b.xy+c.xy;float var=max(0.,a.w-dot(a.xy,a.xy))+max(0.,b.w-dot(b.xy,b.xy))+max(0.,c.w-dot(c.xy,c.xy));
 if(ship2.w>.5&&D<600.){float e=.35;float w0=wakeH(xz);s+=vec2(wakeH(xz+vec2(e,0.))-w0,wakeH(xz+vec2(0.,e))-w0)/e;}
 // capillary detail close to the lens
 float cap=smoothstep(26.,3.,D);if(cap>0.){vec2 q=texture(slope2,xz/2.3+time*.03).xy+texture(slope2,xz.yx/1.07-time*.05).xy;s+=q*.42*cap;}
 vec3 n=normalize(vec3(-s.x,1.,-s.y));float J=a.z*b.z;
 if(under>.5){
  // Snell's window from below: sky through the surface, total reflection outside it.
  n=-n;float cosi=dot(n,v);if(cosi<0.){n=reflect(n,v);cosi=-cosi;}vec3 r=refract(-v,n,1.333);vec3 col;float F=1.;
  vec3 rf=reflect(-v,n);vec3 deep=waterGlow(rf,camPos.y);if(dot(r,r)>.01){F=.02+.98*pow(1.-max(dot(r,-n),0.),5.);vec3 up=normalize(vec3(r.x,max(r.y,.03),r.z));col=mix((skyFull(up,3.)*1.25+sunT*SUNLIGHT*pow(max(dot(up,sun),0.),90.)*2.2)*vec3(.62,.90,.92),deep,F);}else col=deep;
  vec2 q=shipST(xz);float bub=ship2.w>.5?smoothstep(3.4,.4,abs(q.y))*smoothstep(ship2.x*.52,ship2.x*.3,q.x)*exp(min(0.,(q.x+ship2.x*.5)*.018)):0.;bub*=.35+.65*fbm2(xz*.11);col=mix(col,(amb*.5+sunT*2.)*vec3(.30,.55,.58),sat(bub*1.2)*.85);
  float k;o=vec4(fogged(col,rel,k),0.);return;}
 vec3 nv=n;float nd=dot(nv,v);if(nd<.02)nv=normalize(nv+v*(.02-nd));float rough=sqrt(sat(.0011+var*.5+.00012*min(D,600.)*.02));
 float F=.02+.98*pow(1.-sat(dot(nv,v)),5.)/(1.+22.*rough*rough*1.2);
 vec3 r=reflect(-v,nv);r.y=abs(r.y)+rough*.35;r=normalize(r);vec3 refl=skyFull(r,1.+rough*9.);
 vec3 h=normalize(sun+v);float nh=sat(dot(nv,h)),A2=max(rough*rough*1.6,.0009),dd=nh*nh*(A2-1.)+1.;float shd=1.;
 if(shadeOn>.5){vec4 q=sunMat*vec4(rel,1.);vec3 z=q.xyz*.5+.5;if(all(greaterThan(z.xy,vec2(0.)))&&all(lessThan(z.xy,vec2(1.)))){shd=0.;for(int i=0;i<8;i++)shd+=texture(shade,vec3(z.xy+vdisk(i,8.,ign(gl_FragCoord.xy)*6.28)*.006,z.z-.001));shd/=8.;}}
 vec3 E=sunT*SUNLIGHT;vec3 spec=E*min(A2/(PI*dd*dd),70.)*.55*(.02+.98*pow(1.-sat(dot(v,h)),5.))*.25/max(.25,dot(nv,v)+sun.y)*sat(dot(nv,sun)*6.)*shd;
 // body colour: upwelling light, plus light carried through thin crests
 float crest=sat(hgt*.42+.30);vec3 body=vec3(.0030,.0145,.0245)*(amb*2.6+E*sun.y*.35)*(1.+1.6*sat(v.y));
 body+=vec3(.008,.066,.070)*E*(pow(sat(dot(v,-normalize(vec3(sun.x,.0,sun.z)))),3.)*crest*crest*.55+.045*crest)*mix(.35,1.,shd);
 float fn=fbm2(xz*.060),fd=fbm2(xz*.33+7.);float fo=smoothstep(.70,.18,J)*1.05+smoothstep(.10,.40,hgt*.22+(1.-J)*.42)*.38;fo*=foamGain;
 float wk=0.;if(ship2.w>.5){vec2 q=shipST(xz);float L=ship2.x,bk=L*.45-q.x,at=abs(q.y);if(bk>-4.&&bk<420.){float arm=1.0+bk*.30,wd=.5+bk*.05;wk=exp(-pow((at-arm)/wd,2.))*exp(-bk*.028)*smoothstep(-.8,1.4,bk)*1.15;
   float hull=exp(-pow(max(0.,at-ship2.y)/.55,1.3))*step(at,9.)*smoothstep(-1.,.8,bk)*smoothstep(L*1.02,L*.9,bk);wk=max(wk,hull*.95);
   float st=bk-L*.93;if(st>0.)wk=max(wk,(exp(-pow(at/(1.55+st*.045),6.))*exp(-st*.0085)*1.25+exp(-pow((at-1.7-st*.10)/(.5+st*.02),2.))*exp(-st*.02)));}}
 float tot=sat(fo*.75+wk);float lc=texture(grain,xz*.9+vec2(fd*.3,time*.05)).r*.6+texture(grain,xz*2.3-time*.04).r*.4;float cov=smoothstep(.70-.62*tot,.98-.44*tot,fn*.40+fd*.38+lc*.34)*smoothstep(.03,.25,tot);
 vec3 fc=vec3(.66,.70,.72)*(E*(sat(dot(n,sun))*.75+.16)*mix(.4,1.,shd)/PI+amb*1.15)*(.45+.45*fd+.45*lc);
 vec3 col=mix(body,refl,F)+spec;col=mix(col,fc,sat(cov)*.94);
 if(pulse.w>0.){float q=length(xz-pulse.xy)-pulse.z;col+=vec3(1.,.55,.16)*pulse.w*exp(-q*q*.02)*(.3+fd);}
 float k;o=vec4(min(fogged(col,rel,k),vec3(260.)),0.);}`;
SH.caustV=GLSL_HEAD+`uniform sampler2D slope,disp;uniform float tileM,depthM;out vec2 a,b;void main(){int id=gl_VertexID;const int N=256;vec2 g=vec2(id%(N+1),id/(N+1))/float(N);g=g*1.4-.2;vec2 s=textureLod(slope,g,0.).xy;a=g*tileM;b=a-s*depthM*.25;gl_Position=vec4(b/tileM*2.-1.,0.,1.);}`;
SH.caustF=GLSL_HEAD+`in vec2 a,b;out vec4 o;void main(){float A=abs(dFdx(a.x)*dFdy(a.y)-dFdx(a.y)*dFdy(a.x)),B=abs(dFdx(b.x)*dFdy(b.y)-dFdx(b.y)*dFdy(b.x));o=vec4(vec3(min(A/max(B,1e-7),14.)*.5),1.);}`;
// ---------------------------------------------------------------- underwater light shafts and lamps
SH.shafts=GLSL_HEAD+GLSL_ATMOS+GLSL_SKY+GLSL_FOG+RAY+`in vec2 uv;layout(location=0) out vec4 o;layout(location=1) out vec4 o2;uniform sampler2D depthMap,caust;uniform vec2 near_;uniform vec3 camFwd;uniform float causTile;uniform vec4 lamp[2];uniform vec3 lampDir;uniform float lampOn,shaftGain;uniform vec4 beacon;uniform vec4 pulse;uniform sampler3D vol2;
void main(){vec3 d=ray(uv);float z=texture(depthMap,uv).r;float lin=near_.x*near_.y/(near_.y-z*(near_.y-near_.x));float tm=min(lin/max(dot(d,camFwd),.05),70.);vec3 sr=normalize(vec3(sun.x,sun.y+1.1,sun.z));
 const int N=36;float j=ign(gl_FragCoord.xy);vec3 L=vec3(0.);float c=dot(d,sr);
 for(int i=0;i<N;i++){float u=(float(i)+j)/float(N),t=tm*u*u,dt=tm*2.*u/float(N);vec3 p=camPos+d*t;if(p.y>0.)break;vec3 T=exp(-waterExt*t);
  float dep=-p.y;vec2 q=p.xz-sr.xz/sr.y*p.y;float k=textureLod(caust,q/causTile,2.).r;k=pow(max(k,0.),1.6)*1.1;L+=T*dt*sunT*exp(-dep*vec3(.105,.056,.031))*k*k*.75*(.03+hg(c,.62)*.9)*shaftGain;
  if(beacon.w>0.){vec3 r=p-beacon.xyz;float D2=dot(r,r)+.03;L+=T*dt*vec3(1.,.44,.09)*beacon.w*exp(-sqrt(D2)*waterExt*1.2)/(D2+.05)*.014;}
  }
 if(lampOn>0.){vec3 A=.5*(lamp[0].xyz+lamp[1].xyz)-camPos;float tc=dot(A,d),h=sqrt(max(dot(A,A)-tc*tc,1e-4))+.02,a0=atan(-tc/h),a1=atan((tm-tc)/h);const int K=28;
  for(int i=0;i<K;i++){float w=a0+(a1-a0)*(float(i)+j)/float(K),tn=tan(w),t=tc+h*tn,dt=(a1-a0)/float(K)*h*(1.+tn*tn);vec3 p=camPos+d*t,T=exp(-waterExt*t);float n=.55+.9*texture(vol2,p*.16+vec3(0.,time*.01,0.)).r;
   for(int m=0;m<2;m++){vec3 r=p-lamp[m].xyz,ra=r+lampDir*.42;float D=length(r),ax=dot(r,lampDir),cone=smoothstep(.915,.99,dot(normalize(ra),lampDir))*smoothstep(-.02,.06,ax);L+=T*dt*vec3(.86,.96,1.)*cone*exp(-waterExt*D*1.3)*lampOn*n*.0019/(.16+D*.42+D*D*.13);}}}
 o=vec4(L,1.);o2=vec4(0.);}`;
// ---------------------------------------------------------------- terrain
const GLSL_HGT=`uniform sampler2D hgt;
float hT(ivec2 c,int l){int n=2048>>l;return texelFetch(hgt,clamp(c,ivec2(0),ivec2(n-1)),l).r;}
float hB(vec2 p,int l){float n=float(2048>>l);vec2 u=(p+2048.)/4096.*n-(l==0?0.:.5*(1.-1./float(1<<l)));vec2 i=floor(u),f=u-i;vec4 wx=vec4((1.-f.x)*(1.-f.x)*(1.-f.x),3.*f.x*f.x*f.x-6.*f.x*f.x+4.,-3.*f.x*f.x*f.x+3.*f.x*f.x+3.*f.x+1.,f.x*f.x*f.x)/6.,wy=vec4((1.-f.y)*(1.-f.y)*(1.-f.y),3.*f.y*f.y*f.y-6.*f.y*f.y+4.,-3.*f.y*f.y*f.y+3.*f.y*f.y+3.*f.y+1.,f.y*f.y*f.y)/6.;float s=0.;for(int b=0;b<4;b++)for(int a=0;a<4;a++)s+=hT(ivec2(i)+ivec2(a-1,b-1),l)*wx[a]*wy[b];return s;}
`;
SH.terrV=GLSL_HEAD+GLSL_HGT+`uniform mat4 VP;uniform vec4 lvl;/*spacing,snapx,snapz,hole*/uniform int level;uniform sampler2D ground2;uniform float bedOn;uniform vec4 bed;out vec3 rel;out vec2 xz;
float bedH(vec2 p){float x=p.x,z=p.y;return bed.x+1.1*sin(x*.043+1.3*sin(z*.031))+.55*sin(z*.089+x*.037)+.20*sin(x*.21+sin(z*.13)*2.)+.09*sin(z*.47+x*.19)+.045*sin(x*.93+z*.61)+.02*sin(z*2.1-x*1.3);}
void main(){const int N=192;int id=gl_VertexID;ivec2 g=ivec2(id%(N+1),id/(N+1))-N/2;
 vec2 gf=vec2(g);float m=max(abs(gf.x),abs(gf.y))/float(N/2);m=smoothstep(.72,.96,m);vec2 od=mod(gf,2.);vec2 p=vec2(lvl.y,lvl.z)+(gf-od*m)*lvl.x;
 float y;if(bedOn>.5){y=bedH(p);float D=length(p-camPos.xz);y+=(textureLod(ground2,p/8.,max(0.,log2(lvl.x*128.))).r-.24)*.13*(1.-smoothstep(10.,30.,D))*float(level<=2);}else{int l=max(0,level-4);y=hB(p,l);if(level>=4&&m>0.)y=mix(y,hB(p,l+1),m);}
 float D=length(p-camPos.xz);float amp=(1.-smoothstep(14.,44.,D))*float(level<=2);if(amp>0.){float lod=max(0.,log2(lvl.x*128.));y+=(textureLod(ground2,p/8.,lod).r-.24)*.115*amp;}
 xz=p;rel=vec3(p.x-camPos.x,y-camPos.y-D*D/12742000.,p.y-camPos.z);gl_Position=VP*vec4(rel,1.);}`;
const GLSL_SHADOW=`uniform sampler2DShadow shade;uniform mat4 sunMat;uniform float shadeOn,shadeSoft;
float vehShadow(vec3 rel,float bias){if(shadeOn<.5)return 1.;vec4 q=sunMat*vec4(rel,1.);vec3 z=q.xyz*.5+.5;if(any(lessThan(z.xy,vec2(0.)))||any(greaterThan(z.xy,vec2(1.)))||z.z>1.)return 1.;float s=0.,a=ign(gl_FragCoord.xy)*6.283;for(int i=0;i<14;i++)s+=texture(shade,vec3(z.xy+vdisk(i,14.,a)*shadeSoft,z.z-bias));return s/14.;}`;
SH.terrF=GLSL_HEAD+GLSL_ATMOS+GLSL_SKY+GLSL_FOG+GLSL_SHADOW+`in vec3 rel;in vec2 xz;layout(location=0) out vec4 o;uniform sampler2D nrmMap,lightMap,ground,ground2,grain,caust;uniform float bedOn,causTile;uniform vec3 amb;uniform vec4 blob,blob2;uniform vec4 track;/*x,z,dirx,dirz*/uniform float trackOn;uniform vec4 lamp[2];uniform vec3 lampDir;uniform float lampOn;uniform vec4 beacon;uniform vec4 pulse;uniform float wet;
vec3 dn(vec2 p){vec3 t=texture(ground,p).rgb;return vec3(t.xy*2.-1.,t.z);}
void main(){float D=length(rel),y=camPos.y+rel.y+D*D*0.;vec3 v=-rel/D;vec2 u=(xz+2048.)/4096.;vec3 N,alb;float ao=1.,sv=1.,rough=.92;
 float nearF=smoothstep(190.,8.,D),midF=smoothstep(2600.,120.,D);
 if(bedOn>.5){vec3 dx=dFdx(rel),dz=dFdy(rel);N=normalize(cross(dz,dx));if(N.y<0.)N=-N;}
 else{vec4 t=texture(nrmMap,u);N=normalize(vec3(t.x*2.-1.,0.,t.y*2.-1.));N=vec3(t.x*2.-1.,0.,t.y*2.-1.);N.y=sqrt(max(.02,1.-dot(N.xz,N.xz)));N=normalize(N);vec2 l=texture(lightMap,u).rg;sv=l.r;ao=l.g;}
 vec3 w=pow(abs(N),vec3(4.));w/=w.x+w.y+w.z;vec3 P=vec3(xz.x,y,xz.y);
 // three scales of ground, projected on steep faces
 vec3 a=dn(xz/8.),m=dn(xz/47.+.21),m2=dn(xz/293.+.63);vec3 sx=dn(vec2(P.z,P.y*.6)/13.),sz=dn(vec2(P.x,P.y*.6)/13.);
 vec3 nn=N;nn.xz+=(a.xy*.95*nearF+m.xy*.60*midF+m2.xy*.35)*w.y;vec3 fx=dn(vec2(P.z,P.y)/3.1),fz=dn(vec2(P.x,P.y)/3.1);nn.zy+=(sx.xy*.55+fx.xy*.55*nearF)*w.x*midF;nn.xy+=(sz.xy*.55+fz.xy*.55*nearF)*w.z*midF;nn=normalize(nn);
 float cav=mix(1.,mix(.55,1.15,a.z),nearF*w.y)*mix(1.,mix(.72,1.10,m.z),midF);float tint=texture(ground2,xz/8.).g;
 float g1=texture(grain,xz/340.).r,g2=texture(grain,xz/61.).r,g3=texture(grain,xz/2100.).r;
 if(bedOn>.5){alb=mix(vec3(.115,.105,.082),vec3(.19,.175,.135),g2)*mix(.65,1.3,tint)*mix(.75,1.1,a.z);rough=.95;}
 else{
  float slope=1.-N.y;vec3 sand=mix(vec3(.37,.255,.158),vec3(.47,.345,.225),g1);sand=mix(sand,vec3(.33,.235,.16),g2*.4);
  float band=texture(grain,vec2(.37,(y+3.5*g3*4.+2.*g1)/55.)).g*.6+texture(grain,vec2(.11,(y+4.*g3+1.2*g2)/13.)).g*.4;vec3 rock=mix(vec3(.26,.135,.082),vec3(.45,.315,.215),band);rock=mix(rock,vec3(.52,.44,.35),smoothstep(.62,.74,band)*.55);
  float st=smoothstep(.10,.34,slope+(g2-.5)*.12);alb=mix(sand,rock,st);alb*=mix(1.,mix(.55,1.45,tint),nearF*(1.-st)*.85);
  float shore=smoothstep(7.,1.,y);alb=mix(alb,alb*vec3(.38,.36,.36),shore);rough=mix(rough,.35,shore*.8);
 }
 if(trackOn>.5){vec2 r=xz-track.xy;float s=dot(r,track.zw),t=dot(r,vec2(-track.w,track.z));float ln=smoothstep(.27,.20,abs(abs(t)-1.09))*smoothstep(1.9,1.2,s);if(ln>0.&&s>-90.){float tr=.5+.5*sin(s*52.+abs(abs(t)-1.09)*24.);alb*=mix(1.,.70+.22*tr,ln*nearF);nn=normalize(nn+vec3(track.z,0.,track.w)*(tr-.5)*.5*ln*nearF);cav=mix(cav,.95,ln);}}
 vec3 rel2=rel;float vs=vehShadow(rel2,.0012);float bl=1.;
 for(int i=0;i<2;i++){vec4 b=i==0?blob:blob2;if(b.w>0.){vec2 r=(xz-b.xy);float hd=b.z;r=vec2(r.x*cos(hd)+r.y*sin(hd),-r.x*sin(hd)+r.y*cos(hd));vec2 q=max(abs(r)-vec2(1.9,.95)*b.w,0.)/b.w;bl*=1.-.80*exp(-dot(q,q)*2.6);}}
 vec3 E=sunT*SUNLIGHT;vec3 c;
 if(bedOn>.5){c=alb*waterGlow(vec3(0.,1.,0.),y)*1.1*cav;
  if(lampOn>0.)for(int i=0;i<2;i++){vec3 r=(camPos+rel)-lamp[i].xyz;float d2=dot(r,r)+.05,d=sqrt(d2);vec3 L=r/d;float cs=dot(L,lampDir);float cone=smoothstep(.90,.985,cs)+.05*smoothstep(.4,.95,cs);c+=alb*vec3(.86,.96,1.)*cone*sat(dot(nn,-L))*exp(-waterExt*d)/d2*lampOn*cav;}
  if(beacon.w>0.){vec3 r=(camPos+rel)-beacon.xyz;float d2=dot(r,r)+.04,d=sqrt(d2);c+=alb*vec3(1.,.50,.13)*beacon.w*(.25+.75*sat(dot(nn,-r/d)))*exp(-waterExt*d)/d2*cav;}
  if(pulse.w>0.){float q=length((camPos+rel)-pulse.xyz)-pulse.w;c+=alb*vec3(1.,.5,.13)*exp(-q*q*1.8)*4.5/(1.+pulse.w*.35)*cav;}
 }else{
  float nl=sat(dot(nn,sun));vec3 h=normalize(sun+v);float rr=pow(1.-sat(dot(v,h)),5.);
  // retro and forward lobes of dry ground
  float back=pow(sat(dot(v,sun)),6.)*.22,fw=pow(sat(dot(-v,sun)),5.)*.35;
  float sun1=sv*vs;c=alb/PI*(E*nl*(1.+back+fw)*sun1*mix(cav,1.,.35)+amb*PI*(.35+.65*N.y)*ao*cav*bl*1.05+E*sun.y*.10*alb*ao*(.4+.6*slopeUp(N))*sun1);
  c+=E*sun1*nl*(.03+.5*rr)*pow(sat(dot(nn,h)),mix(8.,140.,1.-rough))*mix(.10,1.2,1.-rough);
 }
 float k;o=vec4(fogged(c,rel,k),0.);}`.replace('void main(){float D=length(rel),y=','float slopeUp(vec3 n){return n.y;}\nvoid main(){float D=length(rel),y=');
SH.rockV=GLSL_HEAD+`layout(location=0) in vec3 point;layout(location=1) in vec3 normal;layout(location=2) in vec4 inst;layout(location=3) in vec4 rot;uniform mat4 VP;out vec3 rel,N,L;out float tn;void main(){vec3 p=point*inst.w,q=2.*cross(rot.xyz,p),n=normal,z=2.*cross(rot.xyz,n);p=p+rot.w*q+cross(rot.xyz,q);n=n+rot.w*z+cross(rot.xyz,z);L=point*3.+inst.xyz;tn=fract(inst.x*7.31+inst.z*3.17);rel=inst.xyz+p-camPos;N=n;gl_Position=VP*vec4(rel,1.);}`;
SH.rockF=GLSL_HEAD+GLSL_ATMOS+GLSL_SKY+GLSL_FOG+GLSL_SHADOW+`in vec3 rel,N,L;in float tn;layout(location=0) out vec4 o;uniform sampler2D ground,grain;uniform vec3 amb;uniform vec4 lamp[2];uniform vec3 lampDir;uniform float lampOn;uniform vec4 beacon;uniform float bedOn;
void main(){vec3 n=normalize(N),w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec3 a=texture(ground,L.zy*.5).rgb,b=texture(ground,L.xz*.5).rgb,c=texture(ground,L.xy*.5).rgb;vec3 k=vec3(0.,a.y*2.-1.,a.x*2.-1.)*w.x+vec3(b.x*2.-1.,0.,b.y*2.-1.)*w.y+vec3(c.x*2.-1.,c.y*2.-1.,0.)*w.z;n=normalize(n+k*.8);float cv=a.b*w.x+b.b*w.y+c.b*w.z;
 vec3 alb=mix(vec3(.23,.145,.095),vec3(.42,.32,.235),tn)*(.6+.7*cv);vec3 col;
 if(bedOn>.5){alb=vec3(.10,.10,.085)*(.6+.8*cv);col=alb*waterGlow(vec3(0.,1.,0.),camPos.y+rel.y)*.9;if(lampOn>0.)for(int i=0;i<2;i++){vec3 r=(camPos+rel)-lamp[i].xyz;float d2=dot(r,r)+.05,d=sqrt(d2);vec3 L2=r/d;float cs=dot(L2,lampDir);col+=alb*vec3(.86,.96,1.)*smoothstep(.90,.985,cs)*sat(dot(n,-L2))*exp(-waterExt*d)/d2*lampOn;}
  if(beacon.w>0.){vec3 r=(camPos+rel)-beacon.xyz;float d2=dot(r,r)+.04,d=sqrt(d2);col+=alb*vec3(1.,.50,.13)*beacon.w*sat(dot(n,-r/d)*.8+.2)*exp(-waterExt*d)/d2;}}
 else{float s=vehShadow(rel,.0012);col=alb/PI*(sunT*SUNLIGHT*sat(dot(n,sun))*s+amb*PI*(.55+.45*n.y)*(.5+.5*cv));}
 float q;o=vec4(fogged(col,rel,q),0.);}`;
// ---------------------------------------------------------------- vehicles
SH.meshV=GLSL_HEAD+`layout(location=0) in vec3 point;layout(location=1) in vec3 normal;layout(location=2) in vec2 uvIn;layout(location=3) in uvec4 tag;layout(location=4) in vec4 baked;
uniform mat4 joints[16],jointsP[16],M,MP,VP,prevVP;uniform mat3 view;out vec3 P,L,N,V,O,B;out vec2 T;out vec4 c0,c1;flat out ivec3 K;
void main(){vec3 p=point/7000.,n=normalize(normal);mat4 j=joints[tag.y];L=p;O=n;vec4 pp=jointsP[tag.y]*vec4(p,1.);p=(j*vec4(p,1.)).xyz;n=mat3(j)*n;P=p;N=view*n;V=(M*vec4(p,1.)).xyz;T=uvIn/8000.;B=baked.xyz;K=ivec3(tag.xyz);c0=VP*vec4(V,1.);c1=prevVP*vec4((MP*pp).xyz,1.);gl_Position=c0;}`;
SH.depthV=GLSL_HEAD+`layout(location=0) in vec3 point;layout(location=3) in uvec4 tag;uniform mat4 joints[16],M,sunMat;void main(){gl_Position=sunMat*(M*(joints[tag.y]*vec4(point/7000.,1.)));}`;
SH.depthF=GLSL_HEAD+`void main(){}`;
SH.meshF=GLSL_HEAD+GLSL_ATMOS+GLSL_SKY+GLSL_FOG+GLSL_SHADOW+`in vec3 P,L,N,V,O,B;in vec2 T;in vec4 c0,c1;flat in ivec3 K;layout(location=0) out vec4 color;layout(location=1) out vec4 velO;
uniform mat3 view;uniform sampler2D foil,grain,marks,caust;uniform samplerCube glow;uniform vec4 surfA[36],surfB[36];uniform float scene,envGain,lampGain,navGain,vScale,causTile;uniform vec4 lamp[2];uniform vec3 lampDir;uniform float lampOn;uniform vec4 beacon;uniform vec4 pulse;uniform vec3 fillDir,fillCol;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
 vec4 tri(sampler2D t,float s,vec3 w){return texture(t,L.zy*s)*w.x+texture(t,L.xz*s)*w.y+texture(t,L.xy*s)*w.z;}
 float line(float x,float w){float f=fwidth(x),d=abs(fract(x-.5)-.5);return clamp((w-d)/max(f,1e-5)+.5,0.,1.)*min(1.,w*2./max(f,1e-5)+.0);}
 float noise1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 float ggx(float h,float a2){float d=h*h*(a2-1.)+1.;return a2/(PI*d*d);}
 float vis(float l,float v,float a){float k=a*.5;return .25/((l*(1.-k)+k)*(v*(1.-k)+k));}
 vec2 ab(float r,float v){vec4 q=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(q.x*q.x,exp2(-9.28*v))*q.x+q.y;return vec2(-1.04,1.04)*a+q.zw;}
 void main(){
  int m=K.x;vec4 A=surfA[m],D=surfB[m];
  vec3 base=A.rgb;float metal=A.a,rough=D.x,coat=D.y,scale=D.w;int kind=int(D.z+.5);
  float ao=B.x,cav=B.y,edge=B.z,alpha=1.;
  vec3 o=normalize(O),bump=vec3(0.),emit=vec3(0.);
  vec3 w=pow(abs(o),vec3(5.));w/=w.x+w.y+w.z;
  vec3 g1=tri(grain,.37*scale,w).rgb,g2=tri(grain,1.9*scale,w).rgb;
  float id=fract(float(K.z)*.61803);
  if(kind==1){
   // Coated panel: batch variation, handling marks, grime in recesses, worn edges.
   base*=1.+(id-.5)*.07+(g1.r-.5)*.10;
   rough=clamp(rough+(g1.r-.5)*.20+(g2.g-.5)*.08,.12,1.);
   float grime=clamp((1.-cav)*1.5+(1.-ao)*.35,0.,1.)*(.45+.55*g2.r);
   vec3 soil=scene==2.?vec3(.21,.155,.10):scene==3.?vec3(.05,.055,.055):vec3(.035,.034,.033);
   base=mix(base,soil,grime*(scene==2.?.62:.42));coat*=1.-grime;rough=mix(rough,.85,grime*.7);
   float worn=smoothstep(.52,.95,edge*1.05+(g2.g-.5)*.65+(g1.b-.5)*.4)*(scene==0.?.15:scene==1.?.35:.72);
   base=mix(base,scene==2.?vec3(.30,.28,.25):vec3(.42,.43,.44),worn*.75);metal=mix(metal,.7,worn*.8);rough=mix(rough,.42,worn);
   if(scene==3.){float run=smoothstep(.62,.95,tri(grain,.8,vec3(0.,0.,1.)).b)*smoothstep(1.,.1,P.y);base*=1.-.22*run;}
   if(scene==2.){float dust=clamp(o.y*.55+(1.05-P.y)*.55,0.,1.)*(.35+.65*g1.r);base=mix(base,vec3(.34,.255,.165),dust*.38);rough=mix(rough,.95,dust*.45);coat*=1.-dust;}
   bump=(tri(grain,3.4,w).rgb-.5)*.012;
  }else if(kind==2){
   rough=clamp(rough+(g2.b-.5)*.16+(g1.r-.5)*.14,.08,1.);base*=.90+.2*g1.r;
   float grime=clamp((1.-cav)*1.3+(1.-ao)*.3,0.,1.);base*=1.-.55*grime;rough=mix(rough,.8,grime*.5);
   if(scene==2.){float dust=clamp(.25+o.y*.4+(.9-P.y)*.5,0.,1.)*(.3+.7*g1.r);base=mix(base,vec3(.30,.225,.145),dust*.6);metal*=1.-dust*.75;rough=mix(rough,.95,dust*.7);}
  }else if(kind==3){
   vec3 a=texture(foil,L.zy*scale+id).rgb,b=texture(foil,L.xz*scale+id).rgb,c=texture(foil,L.xy*scale+id).rgb;
   vec3 a2=texture(foil,L.zy*scale*2.7).rgb,b2=texture(foil,L.xz*scale*2.7).rgb,c2=texture(foil,L.xy*scale*2.7).rgb;
   vec2 u=a.rg-.5+(a2.rg-.5)*.45,v=b.rg-.5+(b2.rg-.5)*.45,q=c.rg-.5+(c2.rg-.5)*.45;
   bump=-(w.x*vec3(0.,u.g,u.r)+w.y*vec3(v.r,0.,v.g)+w.z*vec3(q.r,q.g,0.))*1.35;
   float h=w.x*a.b+w.y*b.b+w.z*c.b;ao*=.55+.45*h;base*=.75+.4*h;rough=mix(rough,rough+.16,g2.g);
  }else if(kind==4){
   // Cropped triple-junction cells, interconnects and cover glass.
   vec2 c=T*4.,f=fract(c),fw=fwidth(c);vec2 id2=floor(c);
   vec2 d=abs(f-.5);float crop=d.x+d.y;float e=max(fw.x,fw.y);
   float cell=clamp((.488-max(d.x,d.y))/e+.5,0.,1.)*clamp((.895-crop)/e+.5,0.,1.);
   float bus=max(line(f.x*3.+.5,.018),0.)*.8;float fing=line(f.y*22.,.10)*clamp(1.-fw.y*18.,0.,1.);
   float t=noise1(id2+floor(L.x*3.));vec3 deep=mix(vec3(.0030,.0075,.026),vec3(.0065,.0125,.040),t);
   deep+=vec3(.010,.004,.018)*pow(1.-abs(dot(normalize(N),normalize(-V))),2.);
   base=mix(deep,vec3(.34,.35,.37),max(bus*.8,fing*.10)*.5);
   base=mix(vec3(.15,.145,.14),base,cell);metal=mix(0.,.25+.5*bus,cell);rough=mix(.6,.24+.05*t,cell);coat=mix(.1,1.,cell);
   bump=vec3((noise1(id2)-.5)*.018,(noise1(id2+7.)-.5)*.018,0.);
  }else if(kind==5){
   vec2 q=(w.x>.5?L.zy:w.y>.5?L.xz:L.xy)*11.;float gap=max(line(q.x,.022),line(q.y,.022));
   float t=noise1(floor(q)+3.);base=mix(base*(.92+.1*t),vec3(.12,.12,.13),gap*.8);rough=mix(rough+.06*t,.7,gap);
   bump=vec3(t-.5,noise1(floor(q)+9.)-.5,noise1(floor(q)+5.)-.5)*.02;
  }else if(kind==6){
   base*=.8+.45*g2.g;bump=(tri(grain,4.,w).rgb-.5)*.09;
   if(scene==2.){float d=clamp(.30+(1.-cav)*1.1+.55*(g1.r-.35)-edge*.25,0.,1.);base=mix(base,vec3(.19,.142,.095),d*.55);}
  }else if(kind==7){
   vec2 q=(w.x>.5?L.zy:w.y>.5?L.xz:L.xy)*58.;float fw=max(fwidth(q.x),fwidth(q.y));float k=step(.5,fract((floor(q.x)+floor(q.y))*.25));
   float wv=mix(k,.5,clamp(fw*1.4,0.,1.));base*=.72+.6*wv;rough+=(wv-.5)*.12;
  }else if(kind==8){
   vec3 s=tri(grain,5.5,w).rgb-.5;bump=s*.35*clamp(1.-fwidth(L.x)*70.,0.,1.);base*=.75+.5*g1.r;base=mix(base,vec3(.17,.17,.165),smoothstep(.55,.95,g2.r)*.35);
  }else if(kind==9){
   vec2 q=(w.x>.5?L.zy:w.y>.5?L.xz:L.xy)*34.;float r=max(line(q.x,.16),line(q.y,.16));base=mix(vec3(.002),vec3(.16,.165,.17),r);ao*=mix(.3,1.,r);rough=.55;
  }else if(kind==11){
   emit=base*(m==19?lampGain:navGain);
  }else if(kind==20){
   vec4 t=texture(marks,T);alpha=t.a;if(alpha<.01)discard;base=lin(t.rgb);
   alpha*=1.-.55*smoothstep(.62,.9,g2.r*.6+g1.b*.5);rough=.5+.15*g1.r;
   if(scene==2.)base=mix(base,vec3(.30,.225,.145),.22*g1.r);
  }else if(kind==21){
   float f=fwidth(T.y),v=abs(T.y-.5);alpha=clamp((.30-v)/f+.5,0.,1.)*min(1.,.62/f)*.92;
   float lip=clamp((v-.30)*8.,0.,1.);if(alpha<.01)discard;base=vec3(.012);coat=0.;
  }
  if(scene==4.&&kind!=11){                       // salt film and slight growth in recesses
   base=mix(base,base*vec3(.72,.84,.78),clamp((1.-ao)*.7+(g1.r-.5)*.25,0.,1.)*.6);
  }
  vec3 n=normalize(N),v=normalize(-V);
  if(dot(n,v)<0.)n=reflect(n,v)*1.;
  vec3 smoothN=n;
  if(dot(bump,bump)>0.){vec3 k=bump-o*dot(bump,o);n=normalize(n+view*k);}
  vec3 nx=dFdx(n),ny=dFdy(n);float a=rough*rough;a=sqrt(min(1.,a*a+min(.25,.5*(dot(nx,nx)+dot(ny,ny)))));
  rough=sqrt(a);
  float nv=max(dot(n,v),.02);vec3 F0=mix(vec3(.04),base,metal),diff=base*(1.-metal);
  vec3 h=normalize(sun+v);float nl=max(dot(n,sun),0.),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.);
  float sh=nl>0.?vehShadow(V+normalize(N)*.012*vScale,.0006):0.;
  if(scene==2.)ao*=mix(.45,1.,smoothstep(.0,1.25,P.y+max(0.,abs(P.z)-1.05)*1.2));
  vec3 light=(sunT*SUNLIGHT/PI)*sh;
  if(medium_==2){vec3 wp=camPos+V;vec3 sr=normalize(vec3(sun.x,sun.y+1.1,sun.z));vec2 q=wp.xz-sr.xz/sr.y*wp.y;float k=textureLod(caust,q/causTile,1.).r;light=(sunT*SUNLIGHT/PI)*sh*exp(min(wp.y,0.)*vec3(.075,.040,.034))*(.15+pow(k,1.5)*1.5);}
  vec3 F=F0+(1.-F0)*pow(1.-vh,5.);
  vec3 c=(diff/PI*(1.-F)+F*(kind==10?min(ggx(nh,a*a),2.):ggx(nh,a*a))*vis(nl,nv,a))*light*nl*PI;
  vec3 r=reflect(-v,n);float so=clamp(pow(nv+ao,exp2(-8.*rough-1.))-1.+ao,0.,1.);
  vec3 irr=textureLod(glow,n,5.).rgb,rad=textureLod(glow,r,rough*4.).rgb;vec2 fab=ab(rough,nv);
  vec3 multi=ao/(1.-(1.-ao)*base*.85);
  c+=envGain*(diff*irr*multi+rad*(F0*fab.x+fab.y)*so);
  if(coat>0.){
   float fc=(.04+.96*pow(1.-max(dot(smoothN,v),0.),5.))*coat;vec3 rc=reflect(-v,smoothN);
   vec3 cr=textureLod(glow,rc,.35).rgb*envGain;
   if(kind==10){vec3 ph=.5+.5*cos(6.283*(vec3(0.,.33,.67)+dot(smoothN,v)*1.4+(scale>1.5?.55:.0)));cr*=scale>1.5?mix(vec3(1.),ph*vec3(.9,.6,1.5),.75)*2.2:vec3(.62);cr=min(cr,vec3(scale>1.5?1.4:.55));}
   c=c*(1.-fc)+fc*cr*so;
   float nhc=max(dot(smoothN,h),0.);c+=coat*(.04+.96*pow(1.-vh,5.))*ggx(nhc,.0016+(kind==4?.0009:.002))*vis(max(dot(smoothN,sun),0.),nv,.05)*light*max(dot(smoothN,sun),0.)*PI*(kind==10?.012:.35);
  }
  c+=emit;

  {vec3 hf=normalize(fillDir+v);float nf=sat(dot(n,fillDir)),nq=sat(dot(n,hf));c+=fillCol*(diff*(nf*.85+.15)+F0*ggx(nq,max(a*a,.004))*.25*nf*PI)*mix(ao,1.,.3);}
  if(beacon.w>0.){vec3 r=(camPos+V)-beacon.xyz;float d2=dot(r,r)+.22,d=sqrt(d2);vec3 l2=-r/d;c+=vec3(1.,.50,.13)*beacon.w*exp(-waterExt*d)/d2*(diff*sat(dot(n,l2))+.25*pow(sat(dot(n,normalize(l2+v))),40.)*(1.-rough));}
  if(pulse.w>0.){float q=length((camPos+V)-pulse.xyz)-pulse.w;c+=(diff+.1)*vec3(1.,.5,.13)*exp(-q*q*2.4)*1.7;}
  if(medium_==2&&kind!=11)c+=diff*waterGlow(n,camPos.y+V.y)*.9*ao;
  float kp;c=fogged(c,V,kp);
  color=vec4(c*alpha,alpha);velO=vec4(((c0.xy/c0.w)-(c1.xy/c1.w))*.5*alpha,0.,alpha);
 }`;
SH.blur=`#version 300 es
precision highp float;precision highp int;`+`
 in vec2 uv;out vec4 color;uniform int face;uniform samplerCube src;uniform float rough;
 vec3 dir(){vec2 a=uv*2.-1.;return normalize(face==0?vec3(1.,-a.y,-a.x):face==1?vec3(-1.,-a.y,a.x):face==2?vec3(a.x,1.,a.y):face==3?vec3(a.x,-1.,-a.y):face==4?vec3(a.x,-a.y,1.):vec3(-a.x,-a.y,-1.));}
 void main(){
  vec3 n=dir(),x=normalize(cross(abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.),n)),y=cross(n,x),c=vec3(0.);float w=0.,a=rough*rough;
  const int M=48;
  for(int i=0;i<M;i++){
   float u=(float(i)+.5)/float(M),t=float(i)*2.39996323,ct=rough>1.?sqrt(1.-u):sqrt((1.-u)/(1.+(a*a-1.)*u)),st=sqrt(1.-ct*ct);
   vec3 h=x*st*cos(t)+y*st*sin(t)+n*ct,l=rough>1.?h:reflect(-n,h);float nl=rough>1.?1.:dot(n,l);
   if(nl>0.){c+=textureLod(src,l,rough>1.?3.6:min(4.5,1.+rough*4.2)).rgb*nl;w+=nl;}
  }
  color=vec4(rough<.01?textureLod(src,n,0.).rgb:c/w,1.);
 }`;
// ---------------------------------------------------------------- particles
SH.partV=GLSL_HEAD+`uniform mat4 VP;uniform int kind;uniform vec3 src,vel,up_,right_,srcR;uniform float spread,rate,sizeP,groundY,seedP;uniform vec2 aspect;out vec2 q;out float fade,var;out vec3 rel;flat out int kd;
void main(){int id=gl_VertexID/6,k=gl_VertexID%6;vec2 c=k==0?vec2(-1,-1):k==1?vec2(1,-1):k==2?vec2(1,1):k==3?vec2(-1,-1):k==4?vec2(1,1):vec2(-1,1);float n=float(id)+seedP;vec3 r=vec3(h11(n),h11(n+.37),h11(n+.71)),r2=vec3(h11(n+.13),h11(n+.53),h11(n+.93));q=c;var=r2.x;kd=kind;vec3 p;float s=sizeP;fade=1.;vec2 st=c;
 if(kind==0){// dust: shed behind each axle, lifts and drifts
  float life=4.2*(.45+r.x),a=fract(time/life+r.y);float t=a*life;p=src-vel*t+srcR*((r.z<.5?-1.:1.)*(1.05+.25*(r2.y-.5)))+vel*.16*(1.-exp(-t*1.4))*1.0;p.y=groundY+.08+t*(.32+.55*r2.z)*(1.+spread)+.05;p.x+=(r2.x-.5)*t*2.1;p.z+=(r2.y-.5)*t*2.1;s*=.20+t*(.60+.6*r2.y);fade=smoothstep(0.,.04,a)*pow(1.-a,1.6)/(1.+t*.55)*smoothstep(1.5,8.,length(p-camPos));}
 else if(kind==1){// ballistic: grit or spray droplets
  float life=.9*(.6+.8*r.x),a=fract(time/life+r.y),t=a*life;vec3 v0=up_*(1.2+4.4*r.z)*spread+srcR*(r2.x-.5)*2.4*spread+vel*(.25+.5*r2.y);p=src-vel*t*0.+srcR*(r2.z-.5)*.5+v0*t-vec3(0.,4.9*t*t,0.);p-=vel*t;p+=vel*0.;s*=.35+1.2*r2.y*r2.y;fade=smoothstep(0.,.04,a)*(1.-a);}
 else if(kind==2){// suspended matter, wrapped around the lens
  vec3 b=vec3(spread);p=mod(r*b*vec3(1.,1.,1.)+vel*time-camPos,b)-b*.5+camPos;s*=.4+1.4*r2.x*r2.x;float D=length(p-camPos);fade=smoothstep(spread*.5,spread*.25,D)*smoothstep(.12,.5,D);}
 else if(kind==3){// sheet spray from the bow
  float life=1.25*(.5+r.x),a=fract(time/life+r.y),t=a*life;float sd=r.z<.5?-1.:1.;vec3 v0=srcR*sd*(2.6+5.5*r2.x)*spread+vec3(0.,2.4+5.6*r2.y*r2.z,0.)*spread+vel*(.35+.4*r2.y);p=src-normalize(vel)*r2.z*2.2+srcR*sd*(.25+.55*r2.z)+v0*t-vec3(0.,4.9*t*t,0.)-vel*t;s*=.25+t*(1.1+1.4*r2.x);fade=smoothstep(0.,.05,a)*pow(1.-a,1.4)*smoothstep(.6,3.,length(p-camPos));if(p.y<groundY)fade=0.;}
 else{// bubbles
  float life=2.2*(.5+r.x),a=fract(time/life+r.y),t=a*life;p=src-vel*t+(r-.5)*spread*(.3+t)+vec3(0.,t*(.4+r2.z),0.)+vec3(sin(t*5.+n),0.,cos(t*4.+n))*.05;s*=.3+r2.x;fade=smoothstep(0.,.06,a)*(1.-a);}
 float an=r2.z*6.283+(kind==0?time*(r2.x-.5)*.6:0.);if(kind==0||kind==3)st=mat2(cos(an),sin(an),-sin(an),cos(an))*c;
 vec3 R=vec3(VP[0][0],VP[1][0],VP[2][0]),U=vec3(VP[0][1],VP[1][1],VP[2][1]);R=normalize(R);U=normalize(U);rel=p-camPos+(R*st.x+U*st.y)*s;gl_Position=fade<=.001?vec4(2.,2.,2.,1.):VP*vec4(rel,1.);}`;
SH.partF=GLSL_HEAD+GLSL_ATMOS+GLSL_SKY+GLSL_FOG+`in vec2 q;in float fade,var;in vec3 rel;flat in int kd;layout(location=0) out vec4 o;uniform sampler2D depthMap,grain;uniform vec2 near_,res;uniform vec3 amb,tintP;uniform float alphaP;uniform vec4 lamp[2];uniform vec3 lampDir;uniform float lampOn;uniform vec4 beacon;uniform vec4 pulse;
void main(){float r2=dot(q,q);if(r2>1.)discard;float z=texture(depthMap,gl_FragCoord.xy/res).r,lin=near_.x*near_.y/(near_.y-z*(near_.y-near_.x)),me=near_.x*near_.y/(near_.y-gl_FragCoord.z*(near_.y-near_.x));if(me>lin)discard;float D=length(rel);vec3 d=rel/D;float a=0.;vec3 c;float cs=dot(d,sun);
 if(kd==0||kd==3){vec2 w=q*.17+vec2(var*7.,var*3.);float n=texture(grain,w).r*.65+texture(grain,w*2.7).r*.35;float b=1.-r2;a=sat(b*1.25)*smoothstep(.38,.86,n*.85+b*.30)*sat((lin-me)*(kd==0?1.2:2.5));float th=(1.-r2)*(1.-n*.5);vec3 nn=normalize(vec3(q,.6));
  c=tintP*(sunT*SUNLIGHT*(.09+.42*hg(cs,.55)+.10*hg(cs,-.2))*mix(1.2,.7,th)+amb*.95);}
 else if(kd==1){a=smoothstep(1.,.2,r2);c=tintP*(sunT*SUNLIGHT*(.18+.8*hg(cs,.7))+amb);}
 else{a=exp(-r2*3.5)*(1.-r2);vec3 p=camPos+rel;c=waterGlow(d,p.y)*2.2+sunT*exp(p.y*.06)*.35;if(lampOn>0.)for(int i=0;i<2;i++){vec3 r=p-lamp[i].xyz;float d2=dot(r,r)+.05;c+=vec3(.86,.96,1.)*smoothstep(.91,.98,dot(r/sqrt(d2),lampDir))*lampOn/d2*exp(-waterExt*sqrt(d2))*.55;}
  if(beacon.w>0.){vec3 r=p-beacon.xyz;float d2=dot(r,r)+.05;c+=vec3(1.,.5,.13)*beacon.w/d2*.35*exp(-waterExt*sqrt(d2));}c*=tintP;}
 a*=fade*alphaP;float k;c=fogged(c,rel,k);o=vec4(c*a,a);}`;
// ---------------------------------------------------------------- post
SH.composite=GLSL_HEAD+`in vec2 uv;out vec4 o;uniform sampler2D src,volA,depthMap;uniform vec2 volRes;uniform float volMode;void main(){vec4 c=texture(src,uv);if(volMode>0.){vec2 px=1./volRes;vec4 v=texture(volA,uv)*.28;v+=(texture(volA,uv+px*vec2(.9,.3))+texture(volA,uv+px*vec2(-.3,.9))+texture(volA,uv+px*vec2(-.9,-.3))+texture(volA,uv+px*vec2(.3,-.9)))*.12;v+=(texture(volA,uv+px*vec2(1.7,-.7))+texture(volA,uv+px*vec2(.7,1.7))+texture(volA,uv+px*vec2(-1.7,.7))+texture(volA,uv+px*vec2(-.7,-1.7)))*.06;c.rgb=c.rgb*v.a+v.rgb;c.a*=v.a;}o=c;}`;
SH.lens=GLSL_HEAD+RAY+`in vec2 uv;out vec4 o;uniform sampler2D src,depthMap,velMap;uniform mat4 prevVP;uniform vec3 camDelta;uniform vec2 near_,res;uniform vec3 camFwd;uniform vec4 dof;/*focus,aperture,max,_*/uniform float shutter;
float linz(vec2 u){float z=texture(depthMap,u).r;return near_.x*near_.y/(near_.y-z*(near_.y-near_.x));}
float coc(float z){return clamp(dof.y*(1./dof.x-1./z)*dof.x,-1.,1.)*dof.z;}
void main(){vec4 c0=texture(src,uv);float z=linz(uv);vec3 d=ray(uv);vec3 p=d*(z/max(dot(d,camFwd),.05));bool sky=z>near_.y*.98;
 vec4 a=prevVP*vec4(sky?p*1.:p+camDelta,1.);vec2 v1=uv-(a.xy/a.w*.5+.5);vec2 v2=texture(velMap,uv).xy/max(c0.a,.2);vec2 v=mix(v1,v2,step(.5,c0.a))*shutter;float l=length(v*vec2(1.,res.y/res.x));float mx=.045;if(l>mx)v*=mx/l;
 vec4 s=c0;float w=1.;float j=ign(gl_FragCoord.xy)-.5;float vp=length(v*res);
 if(vp>.75){int n=vp>14.?14:vp>5.?10:6;for(int i=0;i<n;i++){float t=(float(i)+.5+j)/float(n)-.5;vec2 u=uv+v*t;vec4 c=texture(src,u);float m=abs(c.a-c0.a)<.5?1.:(c0.a>.5?.12:.0);s+=c*m;w+=m;}}
 vec4 r=s/w;float cc=abs(coc(z))*res.y;
 if(dof.y>0.){float ang=ign(gl_FragCoord.xy+17.)*6.283;vec3 sum=r.rgb;float ws=1.;float R=max(cc,dof.z*res.y*.6);for(int i=0;i<30;i++){vec2 k=vdisk(i,30.,ang)*R;vec2 u=uv+k/res;float z2=linz(u),c2=abs(coc(z2))*res.y;float len=length(k);float m=smoothstep(len-1.5,len+1.,z2<z?c2:min(c2,max(cc,.0)+.5));vec3 t=texture(src,u).rgb;t=min(t,vec3(60.));sum+=t*m;ws+=m;}r.rgb=sum/ws;}
 o=vec4(r.rgb,c0.a);}`;
SH.down=GLSL_HEAD+`in vec2 uv;out vec4 o;uniform sampler2D src;uniform vec2 px;uniform float first;void main(){vec3 s=vec3(0.);float W=0.;for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){vec2 k=vec2(x,y)-.5;vec3 c=texture(src,uv+k*px*1.0).rgb;float w=exp(-dot(k,k)*.45);if(first>.5){c=min(c,vec3(400.));w/=1.+max(c.r,max(c.g,c.b))*.05;}s+=c*w;W+=w;}o=vec4(s/W,1.);}`;
SH.up=GLSL_HEAD+`in vec2 uv;out vec4 o;uniform sampler2D src,add;uniform vec2 px;uniform float mixK;void main(){vec3 s=texture(src,uv).rgb*4.;s+=(texture(src,uv+px*vec2(1,0)).rgb+texture(src,uv-px*vec2(1,0)).rgb+texture(src,uv+px*vec2(0,1)).rgb+texture(src,uv-px*vec2(0,1)).rgb)*2.;s+=texture(src,uv+px).rgb+texture(src,uv-px).rgb+texture(src,uv+px*vec2(1,-1)).rgb+texture(src,uv+px*vec2(-1,1)).rgb;o=vec4(mix(texture(add,uv).rgb,s/16.,mixK),1.);}`;
SH.streak=GLSL_HEAD+`in vec2 uv;out vec4 o;uniform sampler2D src;uniform vec2 px;uniform float first;void main(){vec3 s=vec3(0.);float W=0.;for(int i=-14;i<=14;i++){float w=exp(-abs(float(i))*.17);vec3 c=texture(src,uv+vec2(float(i)*px.x,0.)).rgb;if(first>.5){float l=max(c.r,max(c.g,c.b));c=min(c,vec3(90.))*smoothstep(9.,30.,l);}s+=c*w;W+=w;}o=vec4(s/W,1.);}`;
SH.grade=GLSL_HEAD+`in vec2 uv;out vec4 o;uniform sampler2D src,bloom,streak;uniform vec2 res;uniform float exposure,bloomK,streakK,fade,flash,grainK,vig,contrast,satK,seed,water;uniform vec3 lift,gain,flashCol,wipeLit,wipeDark;uniform vec4 wipe;/*cover, phase, kind, ring*/
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.62,1.18,-1.18,1.62)*p+7.3;a*=.5;}return s/.97;}
// Vapour or spray rushing past the lens. The pattern depends only on phase, so it carries straight across an edit.
vec4 rush(vec2 p){float n=0.,b=0.,j=ign(gl_FragCoord.xy+fract(seed*.37)*61.);for(int i=0;i<5;i++){float z=exp(-(wipe.y+(float(i)+j)*.030));vec2 q=p*z*(wipe.z>1.5?5.5:3.6)+vec2(3.1,8.7);q=mat2(.80,.60,-.60,.80)*q;vec2 w=vec2(fb(q*.8+11.),fb(q*.8+31.))*1.7;n+=fb(q+w*1.3);b+=fb(q*1.0+w*1.3+vec2(-.16,.30));}n*=.2;b*=.2;
 float r=length(p),e=1.16-wipe.x*1.36,m=smoothstep(e,e+.34,n+.22*(r-.45)*(1.-wipe.x));m=mix(m,1.,smoothstep(.86,1.,wipe.x));float lit=sat(.55+(n-b)*2.6+(n-.5)*.9);return vec4(mix(wipeDark,wipeLit,lit),m);}
vec3 aces(vec3 v){v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b);}
void main(){vec2 c=uv-.5;float r2=dot(c*vec2(res.x/res.y,1.)*.72,c*vec2(res.x/res.y,1.)*.72);vec2 ca=c*r2*.0032;vec2 u=uv;if(water>0.)u+=vec2(sin(uv.y*21.+seed*3.),cos(uv.x*17.+seed*2.3))*.0016*water;
 vec3 x=vec3(texture(src,u-ca).r,texture(src,u).g,texture(src,u+ca).b);vec3 b=texture(bloom,u).rgb;x=mix(x,b,bloomK);x+=texture(streak,u).rgb*vec3(.55,.75,1.)*streakK;x=min(x*exposure,vec3(60.));
 x=mix(x,flashCol,flash);
 if(wipe.x>0.){vec2 p=c*vec2(res.x/res.y,1.);float r=length(p);if(wipe.z<2.5){vec4 q=rush(p);x=mix(x,q.rgb,q.a);}
  else if(wipe.z<3.5){float k=wipe.x,w=.03+k*k*.85;x+=wipeLit*46.*k*k*k/(1.+pow(r/w,2.6)*6.);}
  else{float k=wipe.x,R=wipe.w,o=r-R;x+=wipeLit*(o>0.?34.*k*k*exp(-o/(.012+.62*k*k)):60.*smoothstep(.72,1.,k)*exp(o*mix(60.,1.,smoothstep(.72,1.,k))));}}x*=1.-vig*smoothstep(.10,.95,r2);x=max(x,0.)*gain;float l=dot(x,vec3(.2126,.7152,.0722));x=max(mix(vec3(l),x,satK),0.);x=pow(x/.18,vec3(contrast))*.18;
 x=sat(aces(x*1.55));x=x+lift*(1.-x)*(1.-x);x=mix(12.92*x,1.055*pow(max(x,1e-5),vec3(1./2.4))-.055,step(.0031308,x));
 float g=h21(gl_FragCoord.xy+fract(seed*7.13)*917.)+h21(gl_FragCoord.yx*1.13+fract(seed*3.7)*511.)-1.;x+=g*grainK*(.35+.65*(1.-sat(dot(x,vec3(.33)))));x*=fade;x+=(ign(gl_FragCoord.xy)-.5)/255.;o=vec4(x,1.);}`;
