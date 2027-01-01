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
float sunburst(vec3 ray){
 float y=ray.y;
 vec2 d=ray.xz/max(.04,length(ray.xz));
 float beam=dot(d,vec2(-.87,.49));
 float lobe=pow(max(0.,beam),9.);
 float parallax=dot(d,vec2(-.484,-.875))/max(.14,.37-y);
 float rays=noise2d(vec2(14.*parallax,t*.13))*.37+.24*noise2d(vec2(53.*parallax,t*.22))+.12*noise2d(vec2(190.*parallax,t*.41));
 return lobe*(.22+1.35*rays*rays)*smoothstep(-.42,.24,y);
}
vec3 haze(vec3 ray) {
 float y=ray.y;
 float scatter=exp(-max(0.,-cameraPosition.y-6.)*.041);
 vec3 col=mix(vec3(.012,.148,.228),vec3(.012,.49,.685),smoothstep(-.52,.24,y));
 col+=vec3(.24,.47,.57)*sunburst(ray);
 return col*scatter;
}
float sunlight(vec2 p){
 p=p*3.0+vec2(.28*t,.13*t);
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
 float falloff=exp(-max(0.,d-1.45)*10.8/clarity);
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
 float band=smoothstep(-.005,.116,y+.025*h);
 vec3 c=haze(ray);
 vec3 sky=vec3(.13,.48,.62)+vec3(.27,.42,.46)*(w+h-.58)+vec3(.75,.96,1.)*(.32+sun)*pow(spark,3.);
 sky+=vec3(.55,.64,.69)*sun*smoothstep(.71,1.2,w+h)*1.6;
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
 vec3 sand=mix(vec3(.34,.52,.535),vec3(.93,.84,.68),.44+.28*m+.16*ripples);
 sand*=.57+.55*m+.21*ripples+.2*grain+.14*noise2d(p*86.);
 #ifndef SIMPLE
 sand+=vec3(.46,.57,.46)*sunlight(p)*(.46+.92*m);
 #endif
 vec2 delta=p-vessel.xz+vec2(.21,.085)*(vessel.y-v.y);
 float along=clamp(dot(course,delta),-.78,.73);
 float blur=.06+.086*max(0.,vessel.y-v.y);
 float shadow=1.-smoothstep(.07,.18+blur,length(delta-course*along)+.025*grain);
 sand*=1.-.66*shadow*exp(-max(0.,vessel.y-v.y-.6)*1.3);
 vec3 deltaRay=normalize(v-cameraPosition);
 float depth=exp(-max(0.,-v.y-7.)*.09);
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
