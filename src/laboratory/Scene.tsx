import { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { environment, random, rad } from './model'
import { vertex, water } from './light'
import { parts } from './hardware'
import Chart, { type SceneProps } from './Chart'

type Options = {
  layers:string[]
  boat:number
  camera: string
  quality: string
  part: string
  inspect: boolean
  explode: boolean
  isolate: boolean
  pick: (k: string) => void
}
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
function dispose(root: T.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof T.Mesh || obj instanceof T.Line || obj instanceof T.Points) {
      obj.geometry.dispose()
      for (const m of [obj.material].flat()) m.dispose()
    }
  })
}
export default function Scene(props: SceneProps & Options) {
  const host = useRef<HTMLDivElement>(null),
    state = useRef(props),
    [failed, fail] = useState(false)
  state.current = props
  const { c, inspect, quality, camera } = props
  useEffect(() => {
    if (failed || !host.current) return
    const box = host.current
    let renderer: T.WebGLRenderer
    try {
      renderer = new T.WebGLRenderer({ antialias: quality !== 'Eco', preserveDrawingBuffer: true })
    } catch {
      fail(true)
      return
    }
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, quality === 'High' ? 2 : quality === 'Eco' ? 0.8 : 1.35),
    )
    box.append(renderer.domElement)
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(38, 1, 0.017, 350)
    const ctrl = new OrbitControls(cam, renderer.domElement)
    ctrl.minDistance = 0.25
    ctrl.maxDistance = 100
    ctrl.enabled = inspect || ['Free', 'Orbit'].includes(camera)
    cam.position.set(0.97, 0.49, Math.max(2.36, (4.5 * box.clientHeight) / Math.max(1, box.clientWidth)))
    ctrl.update()
    const resize = new ResizeObserver(() => {
      const w = box.clientWidth,
        h = box.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h, false)
      cam.aspect = w / h
      cam.updateProjectionMatrix()
    })
    resize.observe(box)
    const light = new T.DirectionalLight(0xfff9dd, 3.6)
    light.position.set(6, 9, 4)
    scene.add(light, new T.HemisphereLight(0xf3ffff, 0x648aa4, 2.15))
    const rim = new T.DirectionalLight(0x96e9ff, 2.35)
    rim.position.set(-4, 4, -5)
    scene.add(rim)
    scene.background = new T.Color(0x0d2537)
    let active = true,
      raf = 0,
      last = 0
    const craft: T.Object3D[] = [],
      pieces: { node: T.Object3D; pos: T.Vector3; name: string }[] = []
    const clock = { value: 0 },
      rng = random(c.seed)
    const grid = new T.GridHelper(100, 100, 0x42a8ad, 0x246079)
    grid.position.y = inspect ? -0.68 : -7.99
    if (inspect || c.site < 2) scene.add(grid)
    if (!inspect) {
      scene.fog = new T.FogExp2(c.site === 4 ? 0x206052 : 0x096084, 1.15 / Math.max(3, c.visibility))
      const sky = new T.Mesh(
        new T.SphereGeometry(240, 24, 20),
        new T.ShaderMaterial({
          side: T.BackSide,
          uniforms: { t: clock },
          vertexShader: vertex,
          fragmentShader: water,
        }),
      )
      scene.add(sky)
      const floor = new T.PlaneGeometry(160, 160, 80, 80)
      floor.rotateX(-Math.PI / 2)
      const p = floor.attributes.position
      for (let i = 0; i < p.count; i++) p.setY(i, -environment(c, -p.getZ(i), p.getX(i), 0, 0).seabed)
      floor.computeVertexNormals()
      const material = new T.MeshStandardMaterial({
        color: c.site < 2 ? 0x467a89 : 0xa79e79,
        roughness: 1,
      })
      const position = new T.Vector2()
      material.onBeforeCompile = (shader) => {
        shader.uniforms.missionTime = clock
        shader.uniforms.boatXZ = { value: position }
        shader.vertexShader =
          'varying vec3 bed;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\n bed=position;',
          )
        shader.fragmentShader =
          'uniform vec2 boatXZ; uniform float missionTime; varying vec3 bed;\n' +
          shader.fragmentShader.replace(
            '#include <color_fragment>',
            `#include <color_fragment>
     vec2 p = bed.xz * 3.0;
     float wave = cos(p.x + sin(p.y*1.4 + missionTime*.25)) + sin(p.y + cos(p.x*1.3 + missionTime*.2));
     float band = pow(1.0-min(abs(wave),1.0),6.0);
     float shadow = smoothstep(.03,1.05,length((bed.xz-boatXZ)*vec2(.7,1.5)));
     diffuseColor.rgb *= (.68+band*.76+.05*sin(15.*p.x+sin(p.y)))*(.42+.58*shadow);`,
          )
      }
      const bottom = new T.Mesh(floor, material)
      scene.add(bottom)
      bottom.userData.tracking = position
      scene.userData.bed = position
      function block(
        x: number,
        y: number,
        z: number,
        sx: number,
        sy: number,
        sz: number,
        color: number,
      ) {
        const obj = new T.Mesh(new T.BoxGeometry(sx, sy, sz), new T.MeshStandardMaterial({ color }))
        obj.position.set(x, y, z)
        scene.add(obj)
        return obj
      }
      if (c.site < 2) {
        grid.position.y = c.site ? -9.99 : -7.99
        for (let i = 0; i <= 7; i++)
          for (const side of [-1, 1]) block(5, -i, side * 8, 46, 0.04, 0.05, i % 2 ? 0xffffbf : 0x27cfe5)
        for (const [x, y] of c.route) {
          for (const side of [-1, 1]) block(y, -3, -x + side * 1.5, 0.075, 6, 0.075, 0xffac19)
          block(y, -0.23, -x, 0.08, 0.08, 3, 0xf7cb28)
        }
        block(4, -0.16, 5, 6, 0.34, 2, 0xeae6d3)
      } else {
        if (c.site === 2) {
          for (const z of [6, -30]) block(10, -1, z, 85, 5, 4, 0x446042)
          block(26, 3, -12, 3, 1, 42, 0x56636b)
          for (const z of [2, -8, -24]) block(26, -1, z, 1.5, 9, 1.5, 0x8c9995)
          block(5, -0.18, 3, 8, 0.4, 1.6, 0xba955e)
        }
        const rocks = new T.InstancedMesh(
          new T.DodecahedronGeometry(1, 0),
          new T.MeshStandardMaterial({ color: 0x38585a, flatShading: true }),
          180,
        )
        const kelp = new T.InstancedMesh(
          new T.ConeGeometry(0.075, 1, 4),
          new T.MeshStandardMaterial({ color: 0x62863b }),
          540,
        )
        const o = new T.Object3D()
        for (let i = 0; i < 180; i++) {
          const x = rng() * 50 - 12,
            y = rng() * 50 - 12,
            z = environment(c, x, y, 0, 0).seabed
          o.position.set(y, -z, -x)
          o.scale.set(1 + rng(), 0.24 + rng(), 0.5 + rng())
          o.rotation.set(rng(), rng(), rng())
          o.updateMatrix()
          rocks.setMatrixAt(i, o.matrix)
          for (let k = 0; k < 3; k++) {
            const h = 1 + rng() * 2
            o.position.set(y + (0.5 - rng()), -z + h / 2, -x + rng())
            o.scale.set(1, h, 1)
            o.rotation.set(rng() - 0.5, 0, rng() - 0.5)
            o.updateMatrix()
            kelp.setMatrixAt(i * 3 + k, o.matrix)
          }
        }
        scene.add(rocks, kelp)
      }
      // Research tender, marker buoys and suspended particles.
      block(0, 0.04, -4, 3, 0.52, 1.4, 0xe0672b)
      block(-0.2, 0.55, -4, 1.3, 0.6, 1.2, 0xf4faf1)
      for (const [x, y] of c.polygon) block(y, 0, -x, 0.25, 0.8, 0.25, 0xffc817)
      const cloud = new T.BufferGeometry()
      cloud.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          Array.from({ length: quality === 'Eco' ? 1800 : 12999 }, (_, i) =>
            i % 3 === 1 ? -rng() * 9 : rng() * 34 - 10,
          ),
          3,
        ),
      )
      scene.add(
        new T.Points(
          cloud,
          new T.PointsMaterial({ color: 0xc6f8ff, transparent: true, opacity: 0.48, size: 0.013 }),
        ),
      )
    }
    const marker = new T.Mesh(
      new T.OctahedronGeometry(0.12),
      new T.MeshBasicMaterial({ color: 0xffcf20 }),
    )
    if (!inspect) scene.add(marker)
    new GLTFLoader().load(
      import.meta.env.BASE_URL + 'nautilus.glb',
      ({ scene: model }) => {
        if (!active) {
          dispose(model)
          return
        }
        for (let i = 0; i < (c.pair && !inspect ? 2 : 1); i++) {
          const boat = i ? model.clone() : model
          scene.add(boat)
          craft.push(boat)
          for (const key in parts) {
            const node = boat.getObjectByName(key)
            if (node && i === 0) pieces.push({ node, pos: node.position.clone(), name: key })
          }
        }
        box.dataset.ready = String(pieces.length)
      },
      undefined,
      () => fail(true),
    )
    const ray = new T.Raycaster()
    let down = [0, 0]
    const begin = (e: PointerEvent) => {
      down = [e.clientX, e.clientY]
    }
    const pick = (e: PointerEvent) => {
      if (!inspect || Math.hypot(down[0] - e.clientX, down[1] - e.clientY) > 5) return
      const r = box.getBoundingClientRect()
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - r.left) * 2) / r.width - 1,
          1 - ((e.clientY - r.top) * 2) / r.height,
        ),
        cam,
      )
      for (const hit of ray.intersectObjects(
        pieces.filter((p) => p.node.visible).map((p) => p.node),
        true,
      )) {
        let node: T.Object3D | null = hit.object
        while (node && !parts[node.name]) node = node.parent
        if (node) {
          state.current.pick(node.name)
          break
        }
      }
    }
    box.addEventListener('pointerdown', begin)
    box.addEventListener('pointerup', pick)
    const eye = vec(),
      target = vec(),
      lastTarget = vec()
    function frame(now: number) {
      raf = requestAnimationFrame(frame)
      if (now - last < (quality === 'High' ? 15 : quality === 'Eco' ? 60 : 32) || document.hidden) return
      last = now
      const { frames, f, part, isolate, explode, route } = state.current
      clock.value = f.t + now * 0.00012
      const focus = vec(f.y, -f.z, -f.x)
      scene.userData.bed?.set(f.y, -f.x)
      const wp = route[f.wp]
      marker.visible = !!wp
      if (wp) marker.position.set(wp[1], -f.z, -wp[0])
      craft.forEach((boat, i) => {
        const a = frames[i] || f
        if (!inspect) {
          boat.position.set(a.y, -a.z, -a.x)
          boat.rotation.set(a.roll * rad, a.h * rad, a.pitch * rad, 'YZX')
          boat.visible = !(camera === 'Scientific' && i === 0)
        }
        const screw = boat.getObjectByName('Propeller'),
          rudder = boat.getObjectByName('Rudder'),
          plane = boat.getObjectByName('Planes')
        if (screw) screw.rotation.x = a.shaft
        if (rudder) rudder.rotation.y = a.rudder * 0.55
        if (plane) plane.rotation.z = a.planes * 0.5
      })
      if (inspect) {
        for (const { node, name, pos } of pieces) {
          node.visible = !isolate || part === name
          node.position.copy(pos)
          if (explode) {
            const sign = ['Navigation', 'Science', 'Battery', 'Planes'].includes(name) ? -1 : 1
            if (name !== 'Hull')
              node.position.add(
                vec(
                  pos.x * 0.55,
                  sign * (name === 'Battery' || name === 'Computer' ? 0.68 : 0.29),
                  name === 'Motor' ? 0.33 : 0,
                ),
              )
          }
          if (isolate && name === part) node.position.set(0, 0, 0)
        }
        ctrl.update()
      } else if (camera === 'Orbit') {
        cam.position.add(focus.clone().sub(lastTarget))
        ctrl.target.copy(focus)
        lastTarget.copy(focus)
        ctrl.update()
      } else if (camera === 'Free') ctrl.update()
      else {
        eye.set(1.1, 0.48, Math.max(2.05, 3.45 / cam.aspect))
        target.copy(focus)
        if (camera === 'Scientific') {
          eye.set(0.95, 0.02, 0)
          target.add(vec(6, 0, 0).applyAxisAngle(vec(0, 1, 0), f.h * rad))
        }
        if (camera === 'Surface vessel') eye.set(-f.y, -0.16 + f.z, -4 + f.x)
        if (camera === 'Side') eye.set(0, 0.01, 3.4)
        if (camera !== 'Surface vessel') eye.applyAxisAngle(vec(0, 1, 0), f.h * rad)
        cam.position.copy(focus).add(eye)
        cam.lookAt(target)
        light.intensity = 3.6 * Math.exp(-f.z * 0.035)
      }
      renderer.render(scene, cam)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      active = false
      cancelAnimationFrame(raf)
      resize.disconnect()
      ctrl.dispose()
      box.removeEventListener('pointerup', pick)
      box.removeEventListener('pointerdown', begin)
      dispose(scene)
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [camera, c.site, c.pair, c.seed, c.visibility, inspect, quality, failed])
  return failed ? (
    <>
      <Chart {...props} />
      <span className="dlabel">2D fallback · Component details below</span>
    </>
  ) : (
    <div className="sea" ref={host} />
  )
}
