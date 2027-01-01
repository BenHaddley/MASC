export const vertex = `varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`
export const water = `varying vec3 v;uniform float t;
void main(){
vec3 ray=normalize(v-cameraPosition);
float y=ray.y;
vec2 p=ray.xz/(.44+abs(y))*.95;
float a=sin(p.x*7.+t*.3+sin(p.y*9.))*sin(14.*p.y+sin(p.x*10.+t*.2));
float caustic=pow(.5+.5*cos(19.*a+sin(13.*p.x)),7.);
float beam=pow(.5+.5*sin(27.*ray.x-8.*y+sin(17.*ray.x+t*.21)),4.)*.12;
float light=clamp((y+.30)*1.85,0.,1.);
float shimmer=pow(.5+.5*cos(a*17.+sin(p.x*5.+t*.27)),5.);
float sx=ray.x/max(.13,.46-y);
float shafts=pow(.5+.5*sin(sx*18.+sin(sx*43.+t*.12)+cos(sx*6.)),5.)*light;
vec3 col=mix(vec3(.01,.11,.21),vec3(.025,.62,.74),light);
col+=vec3(.34,.75,.8)*(beam*(light+.15)+caustic*smoothstep(.12,.42,y)*.58);
col+=vec3(.26,.43,.44)*shafts*.5;
col+=vec3(.67,.85,.88)*(shimmer*.31+.18)*smoothstep(.04,.20,y);
gl_FragColor=vec4(col,1.);}`
