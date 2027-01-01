import { useEffect, useRef, useState, type RefObject } from 'react'
import * as T from 'three'
import type { Boat } from '../controller'

function vehicle() {
  const craft = new T.Group()
  const mat = (color: number, metalness = 0.25, roughness = 0.32) =>
    new T.MeshStandardMaterial({ color, metalness, roughness })
  const gold = mat(0xffc018),
    trim = mat(0x172d3b, 0.78, 0.25),
    alloy = mat(0xb7d1d7, 0.65, 0.26)
  function add(g: T.BufferGeometry, m: T.Material, x: number, y = 0, z = 0) {
    const obj = new T.Mesh(g, m)
    obj.position.set(x, y, z)
    craft.add(obj)
    return obj
  }
  function barrel(x: number, r: number, r2: number, length: number, m: T.Material) {
    const mesh = add(new T.CylinderGeometry(r2, r, length, 56), m, x)
    mesh.rotation.z = -Math.PI / 2
    return mesh
  }
  function ball(x: number, y: number, z: number, r: number, m: T.Material) {
    return add(new T.SphereGeometry(r, 36, 22), m, x, y, z)
  }
  barrel(0.16, 0.54, 0.54, 3.3, gold)
  barrel(-1.97, 0.22, 0.535, 1, gold)
  ball(1.8, 0, 0, 0.54, gold).scale.x = 1.28
  barrel(-0.12, 0.545, 0.545, 1.15, mat(0xe4eceb, 0.18))
  for (const x of [-1.51, -0.72, 0.48, 1.48]) {
    barrel(x, 0.55, 0.55, 0.066, trim)
    for (let i = 0; i < 14; i++)
      ball(x, Math.sin(i * 0.45) * 0.55, Math.cos(i * 0.45) * 0.55, 0.017, alloy)
  }
  for (const z of [-0.53, 0.53]) {
    const label = document.createElement('canvas')
    label.width = 512
    label.height = 126
    const ctx = label.getContext('2d')!
    ctx.font = 'bold 87px Arial'
    ctx.fillStyle = '#132137'
    ctx.fillText('MASC-01', 44, 96)
    const tex = new T.CanvasTexture(label)
    tex.colorSpace = T.SRGBColorSpace
    const badge = add(
      new T.PlaneGeometry(1.12, 0.27),
      new T.MeshBasicMaterial({ transparent: true, map: tex }),
      -0.11,
      0.04,
      z * 1.034,
    )
    if (z < 0) badge.rotation.y = Math.PI
  }
  const glass = mat(0x163957, 0.72, 0.15)
  for (const z of [-0.205, 0.205]) {
    ball(2.4, -0.045, z, 0.107, alloy)
    ball(2.451, -0.045, z, 0.088, new T.MeshBasicMaterial({ color: 0xd8ffff }))
  }
  ball(2.46, 0.09, 0, 0.126, trim)
  ball(2.528, 0.09, 0, 0.086, glass)
  ball(0.92, 0.535, 0, 0.15, glass)
  for (const x of [-1.1, 0.91]) add(new T.CylinderGeometry(0.18, 0.18, 0.06, 32), trim, x, 0.54)
  add(new T.CylinderGeometry(0.03, 0.048, 0.35), trim, -1.1, 0.7)
  for (let i = 0; i < 4; i++) {
    const fin = add(new T.BoxGeometry(0.46, 0.69, 0.055), gold, -1.98)
    fin.position.y = Math.cos((i * Math.PI) / 2) * 0.58
    fin.position.z = Math.sin((i * Math.PI) / 2) * 0.58
    fin.rotation.x = (i * Math.PI) / 2
    fin.rotateZ(0.26)
  }
  // Sealed inspection panels and fasteners sit on the cylindrical shell.
  for (const x of [-1.13, 0.95]) {
    for (const sign of [-1, 1]) {
      const panel = add(
        new T.CylinderGeometry(0.545, 0.545, 0.57, 24, 1, true, sign > 0 ? -0.31 : Math.PI - 0.31, 0.62),
        mat(0xe8a70c),
        x,
      )
      panel.rotation.z = -Math.PI / 2
      for (const dx of [-0.25, 0.25])
        for (const dy of [-0.133, 0.133]) ball(x + dx, dy, sign * 0.53, 0.022, trim)
    }
  }
  barrel(-2.57, 0.097, 0.097, 0.45, trim)
  add(new T.TorusGeometry(0.49, 0.044, 14, 48), gold, -2.74).rotation.y = Math.PI / 2
  const rotor = new T.Group()
  for (let i = 0; i < 5; i++) {
    const blade = new T.Mesh(new T.SphereGeometry(1, 12, 8), trim)
    const a = (i * 2 * Math.PI) / 5
    blade.scale.set(0.05, 0.226, 0.083)
    blade.position.set(0, 0.232 * Math.cos(a), 0.232 * Math.sin(a))
    blade.rotation.x = a
    blade.rotateY(0.54)
    rotor.add(blade)
  }
  rotor.position.x = -2.74
  craft.add(rotor)
  return { craft, rotor }
}
const vertex = `varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`
const water = `varying vec3 v;uniform float t;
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
export default function Ocean({
  boat,
  view,
  target,
}: {
  boat: RefObject<Boat>
  view: string
  target: number
}) {
  const ref = useRef<HTMLDivElement>(null),
    [failed, fail] = useState(false)
  useEffect(() => {
    const host = ref.current!
    let renderer: T.WebGLRenderer
    try {
      renderer = new T.WebGLRenderer({ antialias: true, alpha: false })
    } catch {
      fail(true)
      return
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7))
    host.appendChild(renderer.domElement)
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(38, 1, 0.05, 140)
    scene.fog = new T.FogExp2(0x087b98, 0.06)
    const t = { value: 0 }
    const sky = new T.Mesh(
      new T.SphereGeometry(94, 40, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        uniforms: { t },
        vertexShader: vertex,
        fragmentShader: water,
      }),
    )
    scene.add(sky)
    const geo = new T.PlaneGeometry(180, 180, 144, 144)
    geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i)
      pos.setY(i, -2.65 + 0.36 * Math.sin(x * 0.6 + Math.sin(z * 0.8)) + 0.34 * Math.sin(z * 0.7))
    }
    const hull = new T.Vector4()
    const sand = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        uniforms: { t, hull: { value: hull } },
        vertexShader: vertex,
        fragmentShader: `varying vec3 v;uniform float t;uniform vec4 hull;
 void main(){
 vec2 p=v.xz*1.5;float a=sin(p.x+sin(p.y+t*.2))+cos(p.y+sin(p.x+t*.23));
 float q=pow(1.-min(1.,abs(a)),5.);
 float w=.5+.5*sin(p.y*30.+3.*sin(p.x)+sin(p.y*.6));
 vec2 shift=v.xz-hull.xy+vec2(.6,.24);
vec2 local=vec2(dot(shift,hull.zw),dot(shift,vec2(-hull.w,hull.z)));
float shade=smoothstep(.1,1.65,length(local/vec2(2.45,.61)));
float grit=fract(sin(dot(floor(v.xz*112.),vec2(12.9898,78.233)))*43758.5453);
float rings=cos(p.y*4.4+2.*cos(p.x*1.65+t*.13))+sin(p.x*3.1+sin(p.y*2.9+t*.29));
float bright=.5*q+.23*pow(max(0.,1.-abs(rings)),8.);
vec3 col=(vec3(.26,.46,.46)+(.05*w+bright+v.y*.047+.16+.085*grit)*vec3(1.,.92,.68))*mix(.32,1.,shade);
 gl_FragColor=vec4(mix(col,vec3(.02,.26,.35),smoothstep(4.,26.,distance(cameraPosition,v))),1.);
 }`,
      }),
    )
    scene.add(sand)
    const { craft, rotor } = vehicle()
    scene.add(craft, new T.HemisphereLight(0xe0ffff, 0x468db0, 2.25))
    const sun = new T.DirectionalLight(0xfffff6, 3.7)
    sun.position.set(3, 6, 4)
    scene.add(sun)
    let seed = 3
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    const stones = new T.InstancedMesh(
      new T.DodecahedronGeometry(1, 0),
      new T.MeshStandardMaterial({ color: 0x24444c, flatShading: true }),
      460,
    )
    const item = new T.Object3D()
    for (let i = 0; i < 460; i++) {
      const x = random() * 85 - 20,
        z = random() * 42 - 30,
        s = Math.abs(z) > 6 ? 0.4 + random() * 1.9 : 0.12 + random() * 0.35
      item.position.set(x, -2.58, z)
      item.rotation.set(random(), random(), random())
      item.scale.set(1.4 * s, s, s)
      item.updateMatrix()
      stones.setMatrixAt(i, item.matrix)
    }
    scene.add(stones)
    // A sparse forest of tapered kelp blades, anchored either side of the initial route.
    const blades: number[] = []
    for (let i = 0; i < 470; i++) {
      const x = i < 18 ? -3 + random() * 0.8 : i < 34 ? 4.1 + random() * 0.34 : random() * 61 - 6
      const z =
        i < 18 ? 1.45 + random() * 0.35 : i < 34 ? 0.28 + random() * 0.48 : (random() - 0.58) * 37
      if (i >= 34 && Math.abs(z) < 4) continue
      const h = 0.58 + random() * 1.62,
        phase = random() * 6
      function point(j: number, sign: number) {
        const f = j / 9
        return [
          x + 0.13 * Math.sin(f * 5 + phase) + 0.38 * f + sign * 0.044 * (1 - f * f),
          -2.67 + h * f,
          z + 0.1 * Math.sin(7 * f + phase),
        ]
      }
      for (let j = 0; j < 9; j++)
        blades.push(
          ...point(j, -1),
          ...point(j, 1),
          ...point(j + 1, 1),
          ...point(j, -1),
          ...point(j + 1, 1),
          ...point(j + 1, -1),
        )
    }
    const kelp = new T.BufferGeometry()
    kelp.setAttribute('position', new T.Float32BufferAttribute(blades, 3))
    kelp.computeVertexNormals()
    scene.add(
      new T.Mesh(
        kelp,
        new T.MeshStandardMaterial({ color: 0x577738, side: T.DoubleSide, roughness: 0.7 }),
      ),
    )
    const guide = new T.Line(
      new T.BufferGeometry().setFromPoints([new T.Vector3(0.35, 0, 0), new T.Vector3(3.72, 0, 0)]),
      new T.LineDashedMaterial({ color: 0x35ffe3, dashSize: 0.085, gapSize: 0.075 }),
    )
    guide.computeLineDistances()
    const marker = new T.Mesh(
      new T.OctahedronGeometry(0.1),
      new T.MeshBasicMaterial({ color: 0xffe452 }),
    )
    marker.position.x = 3.72
    guide.add(marker)
    scene.add(guide)
    const bubbles = new T.BufferGeometry()
    const coords = []
    for (let i = 0; i < 3900; i++) coords.push(random() * 95 - 26, random() * 14 - 3, random() * 40 - 24)
    bubbles.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    const particles = new T.Points(
      bubbles,
      new T.PointsMaterial({ size: 0.019, color: 0xdaffff, transparent: true, opacity: 0.44 }),
    )
    scene.add(particles)
    const resize = new ResizeObserver(() => {
      const w = host.clientWidth,
        h = host.clientHeight
      if (!w || !h) return
      cam.aspect = w / h
      cam.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    resize.observe(host)
    let id = 0
    function frame() {
      const b = boat.current
      t.value = b.time
      const h = (b.h * Math.PI) / 180
      craft.position.set(b.x, 0.045 * Math.sin(b.time * 1.5), -b.y)
      craft.rotation.set(0, Math.PI / 2 - h, -0.027 * Math.cos(b.time), 'YXZ')
      hull.set(b.x, -b.y, Math.sin(h), -Math.cos(h))
      guide.position.copy(craft.position)
      guide.rotation.y = Math.PI / 2 - (target * Math.PI) / 180
      rotor.rotation.x = b.time * 12
      particles.position.y = 0.4 * Math.sin(t.value * 0.25)
      const offset =
        view === 'Chase'
          ? new T.Vector3(-6.6, 1.65, 2.7)
          : view === 'Overhead'
            ? new T.Vector3(0, 9, 0.1)
            : new T.Vector3(3.2, 0.79, 6.35)
      if (view !== 'Overhead') offset.applyAxisAngle(new T.Vector3(0, 1, 0), craft.rotation.y)
      offset.multiplyScalar(Math.max(1, 1.22 / (cam.aspect * 0.76)))
      cam.position.copy(craft.position).add(offset)
      cam.lookAt(craft.position)
      sky.position.copy(cam.position)
      renderer.render(scene, cam)
      id = requestAnimationFrame(frame)
    }
    frame()
    return () => {
      cancelAnimationFrame(id)
      resize.disconnect()
      scene.traverse((o: any) => {
        o.geometry?.dispose()
        o.material?.map?.dispose()
        o.material?.dispose()
      })
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [view, boat, target])
  return (
    <div className={'ocean' + (failed ? ' failed' : '')} ref={ref}>
      {failed && <p>WebGL unavailable. Use Chart or Sensors to follow the live mission.</p>}
    </div>
  )
}
