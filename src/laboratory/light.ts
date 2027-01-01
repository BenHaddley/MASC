export const vertex = `varying vec3 v;
void main(){
 v=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
}`
// A common water column for the surface, sediment and vegetation. Colours here are display RGB.
export const ocean = `
varying vec3 v;
uniform float t;
uniform float clarity;
uniform float surveyLight;
uniform float pitch;
uniform vec3 vessel;
uniform vec2 course;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise2d(vec2 p){
 vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float fractal(vec2 p){
 mat2 r=mat2(1.62,1.24,-1.24,1.62);
 float x=.5*noise2d(p);p=r*p+17.;
 x+=.25*noise2d(p);p=r*p+17.;
 x+=.125*noise2d(p);p=r*p+17.;
 return x+.0625*noise2d(p);
}
// Ripple slopes bend incident sunlight at the air / seawater boundary.
vec3 bentSun(vec2 p){
 vec2 slope=vec2(.14*sin(3.1*p.x+1.6*p.y-.96*t)+.087*cos(4.8*p.y+t),
                 .116*cos(2.71*p.y+.5*p.x-.71*t)-.047*sin(6.*p.x+t));
 return refract(normalize(vec3(.47,-1.,-.24)),normalize(vec3(slope.x,1.,slope.y)),1./1.333);
}
float sunburst(vec3 ray){
 float y=ray.y;
 vec2 d=ray.xz/max(.04,length(ray.xz));
 float beam=dot(d,vec2(-.87,.49));
 float lobe=pow(max(0.,beam),9.);
 vec3 bend=bentSun(d*3.+cameraPosition.xz*.18);
 float parallax=(dot(d,vec2(-.484,-.875))+.078*bend.z)/max(.14,.37-y);
 float rays=noise2d(vec2(14.*parallax,t*.13))*.37+.24*noise2d(vec2(53.*parallax,t*.22))+.12*noise2d(vec2(190.*parallax,t*.41));
 return lobe*(.22+1.35*rays*rays)*smoothstep(-.42,.24,y);
}
vec3 haze(vec3 ray) {
 float y=ray.y;
 float scatter=exp(-max(0.,-cameraPosition.y-6.)*.041);
 vec3 col=mix(vec3(.012,.148,.228),vec3(.012,.49,.685),smoothstep(-.52,.24,y));
 col+=vec3(.295,.51,.57)*sunburst(ray);
 return col*scatter*exp(-vec3(.073,.016,.006)*max(0.,-cameraPosition.y-6.));
}
float sunlight(vec2 p){
 vec3 refracted=bentSun(p*.84);
 p+=.7*refracted.xz/max(.12,-refracted.y);
 p=p*3.05+vec2(.20*t,.12*t);
 p+=.19*vec2(noise2d(p*4.+.11*t),noise2d(p*5.1-.17*t));p+=1.18*vec2(noise2d(p*1.55+t*.37),noise2d(p*1.24+.14*t));
 float a=4.,b=4.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec2 cell=vec2(i,j);
  float s=hash(floor(p)+cell);
  vec2 delta=cell-fract(p)+.5+.38*sin(vec2(100.*s,63.*s)+t*.68);
  float l=dot(delta,delta); b=min(b,max(l,a));a=min(a,l);
 }
 float e=sqrt(b)-sqrt(a);
 return .82*exp(-e*9.)+.42*exp(-e*37.);
}
vec3 throughWater(vec3 color){
 vec3 delta=v-cameraPosition;
 float d=length(delta);
 vec3 falloff=exp(-max(0.,d-1.45)*vec3(10.,8.9,8.5)/clarity);
 color*=exp(-vec3(.098,.031,.009)*max(0.,-v.y-7.));
 return mix(haze(normalize(delta)),color,falloff);
}
`
export const water =
  ocean +
  `
void main(){
 vec3 ray=normalize(v-cameraPosition);
 float y=ray.y;
 vec2 p=ray.xz/max(y,.015);
 p+=cameraPosition.xz*.047;
 float h=fractal(p*.47+t*.27);
 float w=fractal(p*vec2(.85,1.24)+vec2(t,-t*.8)+1.4*h);
 float spark=1.-abs(sin(10.*w+4.*h));
 float sun=pow(max(0.,dot(normalize(ray.xz),vec2(-.87,.49))),14.);
 float band=smoothstep(.002,.135,y+.036*h+.022*w);
 float windowLight=pow(max(0.,dot(normalize(ray.xz),vec2(-.82,.572))),25.);
 band*=.61+.39*windowLight;
 vec3 c=haze(ray);
 vec3 lightDir=bentSun(p*1.7);
 float glint=smoothstep(.03,.14,length(lightDir.xz-vec2(.315,-.171)));
 spark*=1.16-.25*glint;
 vec3 sky=vec3(.13,.48,.62)+vec3(.27,.42,.46)*(w+h-.58)+vec3(.75,.96,1.)*(.32+sun)*pow(spark,3.);
 sky+=vec3(.55,.64,.69)*sun*smoothstep(.71,1.2,w+h)*1.6;
 sky+=windowLight*vec3(.22,.23,.19);
 sky*=exp(-vec3(.105,.047,.031)*max(0.,-cameraPosition.y-7.));
 gl_FragColor=vec4(mix(c,sky,band),1.);
}`
export const sediment =
  ocean +
  `
void main(){
 vec2 p=v.xz;
 float grain=hash(floor(p*760.));
 float m=fractal(p*3.);
 float ridges=sin(45.*p.y+21.*p.x+5.*m+1.8*sin(p.x*4.));
 float ripples=pow(.5+.5*ridges,2.)*(.65+.4*noise2d(12.*p));
 vec3 sand=mix(vec3(.49,.54,.49),vec3(1.,.915,.72),.50+.30*m+.18*ripples);
 sand*=.59+.55*m+.23*ripples+.2*grain+.14*noise2d(p*86.);
 #ifndef SIMPLE
 sand+=vec3(.65,.68,.51)*sunlight(p)*(.46+.92*m);
 #endif
 vec2 delta=p-vessel.xz+vec2(.21,.085)*(vessel.y-v.y);
 float along=clamp(dot(course,delta),-.78,.73);
 float blur=.06+.086*max(0.,vessel.y-v.y);
 float shadow=1.-smoothstep(.07,.18+blur,length(delta-course*along)+.025*grain);
 sand*=1.-.66*shadow*exp(-max(0.,vessel.y-v.y-.6)*1.3);
 vec3 deltaRay=normalize(v-cameraPosition);
 // Twin survey lamps use the physical hull pose and electrical brightness.
 vec2 relative=p-vessel.xz;
 vec3 local=vec3(dot(relative,course),v.y-vessel.y,dot(relative,vec2(-course.y,course.x)));
 local.xy=mat2(cos(pitch),-sin(pitch),sin(pitch),cos(pitch))*local.xy;
 vec3 fromLamp=vec3(local.x-.824,local.y+.042,abs(local.z)-.127);
 float cone=smoothstep(.82,.964,dot(normalize(fromLamp),normalize(vec3(.52,-.19,.84))));
 sand+=surveyLight*cone*vec3(.45,.54,.61)/(1.+3.2*dot(fromLamp,fromLamp));
 float depth=exp(-max(0.,-v.y-7.)*.052);
 gl_FragColor=vec4(throughWater(sand*depth),1.);
}`
export const forestVertex = `varying vec3 v;varying vec3 norm;varying vec2 height;uniform float t;uniform float drift;
void main(){
 v=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
 norm=normalize(mat3(instanceMatrix)*normal);
 height=uv;
 #ifdef PLANT
 v.xz+=uv.y*uv.y*vec2(.06*sin(2.*v.x+t*.89+v.y*1.5)+drift,.067*cos(3.*v.z+t+2.*v.y));
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
}`
export const forestFragment =
  ocean +
  `
varying vec3 norm;varying vec2 height;
void main(){
 vec3 n=normalize(norm);
 #ifdef PLANT
 float light=.55+.45*dot(n,vec3(.34,.88,.32));
 float edge=smoothstep(.28,.49,abs(height.x-.5));
 vec3 c=mix(vec3(.028,.174,.139),vec3(.57,.64,.16),light*height.y);
 c+=.08*edge+.08*pow(abs(sin(height.x*16.)),7.)*height.y;
 #else
 float f=fractal(v.xz*16.+v.y*3.);
 float light=clamp(.08+.8*dot(n,vec3(.28,.86,.34))+.45*(f-.5),0.,1.);
 vec3 c=mix(vec3(.024,.102,.15),vec3(.39,.37,.27),light);
 c+=(f-.38)*.47+.13*noise2d(v.xz*180.)-.075;
 #ifndef SIMPLE
 c+=light*(.14+.6*sunlight(v.xz+v.y*.14))*smoothstep(.19,.6,f);
 #endif
 #endif
 gl_FragColor=vec4(throughWater(c),1.);
}`
