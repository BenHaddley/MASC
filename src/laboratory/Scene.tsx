import { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { environment, rad } from './model'
import { reef, lighting, coatings } from './Reef'
import { parts } from './hardware'
import Chart, { type SceneProps } from './Chart'

type Options = {
  layers: string[]
  boat: number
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
  const [auto, tune] = useState(2)
  const level =
    quality === 'Auto' ? auto : Math.max(0, ['Low', 'Medium', 'High', 'Ultra'].indexOf(quality))
  const overlay = useRef<SVGSVGElement>(null)
  useEffect(() => {
    if (failed || !host.current) return
    const box = host.current
    let renderer: T.WebGLRenderer
    try {
      renderer = new T.WebGLRenderer({ antialias: level > 0, preserveDrawingBuffer: true })
    } catch {
      fail(true)
      return
    }
    const gl = renderer.getContext(),
      ext = gl.getExtension('WEBGL_debug_renderer_info')
    const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''
    box.dataset.gpu = gpu
    if (quality === 'Auto' && level > 0 && /SwiftShader|llvmpipe/.test(gpu)) {
      renderer.dispose()
      renderer.forceContextLoss()
      tune(0)
      return
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, [0.85, 1.25, 1.75, 2][level]))
    box.append(renderer.domElement)
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(35, 1, 0.017, 350)
    cam.aspect = box.clientWidth / Math.max(1, box.clientHeight)
    cam.updateProjectionMatrix()
    const ctrl = new OrbitControls(cam, renderer.domElement)
    ctrl.minDistance = 0.25
    ctrl.maxDistance = 100
    const free = camera === 'Free camera',
      follow = camera === 'Follow camera'
    ctrl.enabled = inspect || free || follow || camera === 'Orbit camera'
    ctrl.enablePan = inspect || free
    ctrl.enableDamping = true
    ctrl.dampingFactor = 0.14
    ctrl.zoomSpeed = 0.62
    cam.position.set(
      0.97,
      0.49,
      Math.max(2.36, (4.5 * box.clientHeight) / Math.max(1, box.clientWidth)),
    )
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
    const lamps = lighting(renderer, scene, level)
    scene.background = new T.Color(0x0d2537)
    let active = true,
      raf = 0,
      last = 0,
      disposeFilm = () => {}
    const bulbs: T.MeshStandardMaterial[][] = []
    const craft: T.Object3D[] = [],
      pieces: { node: T.Object3D; pos: T.Vector3; name: string }[] = []
    const drawReef = inspect ? null : reef(scene, c, level)
    const grid = new T.GridHelper(100, 100, 0x42a8ad, 0x246079)
    grid.position.y = inspect ? -0.68 : -7.99
    if (inspect || c.site < 2) scene.add(grid)
    if (!inspect) {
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
          for (const side of [-1, 1])
            block(5, -i, side * 8, 46, 0.04, 0.05, i % 2 ? 0xffffbf : 0x27cfe5)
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
      }
      // Research tender, marker buoys and suspended particles.
      block(0, 0.04, -4, 3, 0.52, 1.4, 0xe0672b)
      block(-0.2, 0.55, -4, 1.3, 0.6, 1.2, 0xf4faf1)
      for (const [x, y] of c.polygon) block(y, 0, -x, 0.25, 0.8, 0.25, 0xffc817)
    }
    new GLTFLoader().load(
      import.meta.env.BASE_URL +
        'models/nautilus/MASC-01' +
        (level === 0 ? '-low' : level === 1 ? '-medium' : '') +
        '.glb',
      ({ scene: model }) => {
        if (!active) {
          dispose(model)
          return
        }
        disposeFilm = coatings(model, level)
        for (let i = 0; i < (c.pair && !inspect ? 2 : 1); i++) {
          const boat = i ? model.clone() : model
          // Each boat needs separate lamp materials even when it shares hull geometry.
          bulbs[i] = []
          boat.getObjectByName('Headlight')?.traverse((node) => {
            if (node instanceof T.Mesh && node.material.name === 'Survey lamp') {
              node.material = node.material.clone()
              bulbs[i].push(node.material)
            }
          })
          scene.add(boat)
          craft.push(boat)
          for (const key in parts) {
            const node = boat.getObjectByName(key)
            if (node && i === 0) pieces.push({ node, pos: node.position.clone(), name: key })
          }
        }
        box.dataset.quality = String(level)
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
      focus = vec(),
      up = vec(0, 1, 0),
      offset = vec(),
      pt = vec(),
      look = vec()
    let lastH = 0,
      init = false,
      rateStart = 0,
      draws = 0,
      slow = 0,
      lastWidth = 0
    const keys = new Set<string>()
    const el = renderer.domElement
    el.tabIndex = 0
    el.setAttribute(
      'aria-label',
      'Nautilus 3D camera. Drag to orbit and scroll to zoom. In free camera use W A S D.',
    )
    el.onkeydown = (e) => keys.add(e.key.toLowerCase())
    el.onkeyup = (e) => keys.delete(e.key.toLowerCase())
    el.onblur = () => keys.clear()
    function layers() {
      const svg = overlay.current
      if (!svg || inspect) return
      const { frames, boat, history, route, samples, c, layers: opts } = state.current
      const f = frames[boat] || frames[0]
      if (boat && frames[boat]) {
        svg.style.display = 'none'
        return
      }
      svg.style.display = ''
      const w = box.clientWidth,
        h = box.clientHeight
      function project(e: number, n: number, d: number) {
        pt.set(n, -d, -e).project(cam)
        return [(0.5 + pt.x * 0.5) * w, (0.5 - pt.y * 0.5) * h, pt.z]
      }
      function path(name: string, points: number[][]) {
        const node = svg!.querySelector<SVGPathElement>('#' + name)!
        let pen = false
        const str = points
          .map(([x, y, z]) => {
            if (z >= 1 || z <= -1) {
              pen = false
              return ''
            }
            const code = pen ? 'L' : 'M'
            pen = true
            return code + x.toFixed(1) + ' ' + y.toFixed(1)
          })
          .join('')
        if (node.getAttribute('d') !== str) node.setAttribute('d', str)
      }
      const [x, y] = project(f.x, f.y, f.z)
      const start = [x, y, 0]
      const inView = (p: number[]) => p[2] < 1 && p[2] > -1
      const routePoint = route[f.wp],
        after = routePoint && project(routePoint[0], routePoint[1], f.z)
      const unit = Math.min(w / 1070, h / 480)
      if (opts.includes('Current waypoint') && after) {
        let [u, v] = after
        // Beyond the camera frustum, use a bearing cue inside the safe frame.
        if (!inView(after) || u > w * 0.93 || u < w * 0.07 || v < h * 0.07 || v > h * 0.93) {
          const hdg = Math.atan2(routePoint[0] - f.x, routePoint[1] - f.y)
          const [a, b] = project(f.x + 0.15 * Math.sin(hdg), f.y + 0.15 * Math.cos(hdg), f.z)
          const dx = a - x,
            dy = b - y
          const gain = Math.min(
            (dx > 0 ? 0.92 * w - x : x - 0.08 * w) / Math.max(0.001, Math.abs(dx)),
            (dy > 0 ? 0.88 * h - y : y - 0.12 * h) / Math.max(0.001, Math.abs(dy)),
          )
          u = x + gain * dx
          v = y + gain * dy
          if (follow && Math.abs(dx) > Math.abs(dy)) v = h * (0.477 + 0.17 * Math.sin(hdg - f.h * rad))
        }
        const side = 11 * unit
        path('diamond', [
          [u, v - side, 0],
          [u + side, v, 0],
          [u, v + side, 0],
          [u - side, v, 0],
        ])
        const front = project(f.x + 1.003 * Math.sin(f.h * rad), f.y + 1.003 * Math.cos(f.h * rad), f.z)
        path('wp-line', inView(front) ? [front, [u, v, 0]] : [])
      } else {
        path('diamond', [])
        path('wp-line', [])
      }
      const stern = project(f.x - 1.093 * Math.sin(f.h * rad), f.y - 1.093 * Math.cos(f.h * rad), f.z)
      const past = history
        .slice(-140)
        .filter((a) => Math.hypot(f.x - a.x, f.y - a.y) > 1.055)
        .map((a) => project(a.x, a.y, a.z))
      path('wake', opts.includes('Previous track') ? [...past, stern] : [])
      path(
        'plan',
        opts.includes('Planned route')
          ? [
              start,
              ...route.map(([e, n]) => {
                const a = project(e, n, f.z)
                if (inView(a) && a[0] > 0 && a[0] < w && a[1] > 0 && a[1] < h) return a
                const br = Math.atan2(e - f.x, n - f.y)
                const [dx] = project(f.x + 0.2 * Math.sin(br), f.y + 0.2 * Math.cos(br), f.z)
                return [dx > x ? w * 0.94 : w * 0.06, h * (0.5 + 0.35 * Math.sin(br - f.h * rad)), 0]
              }),
            ]
          : [],
      )
      path(
        'heading',
        opts.includes('Heading vector')
          ? [start, project(f.x + Math.sin(f.h * rad) * 1.2, f.y + Math.cos(f.h * rad) * 1.2, f.z)]
          : [],
      )
      const env = environment(c, f.x, f.y, f.z, f.t)
      path(
        'current',
        opts.includes('Current direction')
          ? [start, project(f.x + env.u * 5, f.y + env.v * 5, f.z)]
          : [],
      )
      const dot = (x: number, y: number) => `M${x} ${y}m-5,0a5,5 0 1,0 10,0a5,5 0 1,0 -10,0`
      const est = project(f.NAV_X, f.NAV_Y, f.z)
      svg
        .querySelector('#fix')!
        .setAttribute('d', opts.includes('Estimated position') ? dot(est[0], est[1]) : '')
      svg.querySelector('#dots')!.setAttribute(
        'd',
        (opts.includes('Actual position') ? dot(x, y) : '') +
          (opts.includes('Scientific sampling points')
            ? samples
                .slice(-200)
                .map((s) => project(s.x, s.y, s.z))
                .filter(inView)
                .map((p) => dot(p[0], p[1]))
                .join('')
            : ''),
      )
      path(
        'coverage',
        opts.includes('Sensor coverage')
          ? Array.from({ length: 65 }, (_, i) =>
              project(
                f.x + c.footprint * Math.cos((i * Math.PI) / 32),
                f.y + c.footprint * Math.sin((i * Math.PI) / 32),
                env.seabed,
              ),
            )
          : [],
      )
    }
    function frame(now: number) {
      raf = requestAnimationFrame(frame)
      if (document.hidden) {
        rateStart = 0
        return
      }
      if (now - last < (level === 0 ? 22 : 12)) return
      const dt = Math.min(0.1, (now - last) * 0.001)
      last = now
      const { frames, part, isolate, explode, boat } = state.current
      const f = frames[boat] || frames[0]
      focus.set(f.y, -f.z, -f.x)
      if (inspect) focus.set(0, 0, 0)
      drawReef?.(f, focus)
      lamps.set(focus, f.t)
      for (let i = 0; i < craft.length; i++) {
        const vessel = craft[i],
          a = frames[i] || f
        if (!inspect) {
          vessel.position.set(a.y, -a.z, -a.x)
          vessel.rotation.set(a.roll * rad, a.h * rad, a.pitch * rad, 'YZX')
          vessel.visible = !(camera === 'Vehicle camera' && a === f)
        }
        const dome = vessel.getObjectByName('SensorDome')
        if (dome) dome.rotation.y = (a.scan ?? 0) * rad
        for (const bulb of bulbs[i]) {
          const strength = a.lights ?? 0.65
          bulb.emissiveIntensity = 3.1 * strength
          bulb.color.setRGB(0.025 + 0.825 * strength, 0.04 + 0.92 * strength, 0.06 + 0.94 * strength)
        }
        const screw = vessel.getObjectByName('Propeller')
        if (screw) screw.rotation.x = a.shaft
        for (const name of ['RudderUpper', 'RudderLower', 'DivePlaneLeft', 'DivePlaneRight']) {
          const fin = vessel.getObjectByName(name)
          if (fin) {
            if (name.startsWith('Rudder')) fin.rotation.y = (a.rudder * Math.PI) / 6
            else fin.rotation.z = a.planes * 25 * rad
          }
        }
      }
      if (craft.length) {
        box.dataset.scan = String(craft[0].getObjectByName('SensorDome')?.rotation.y)
        box.dataset.light = String(bulbs[0][0]?.emissiveIntensity)
        box.dataset.plane = String(craft[0].getObjectByName('DivePlaneLeft')?.rotation.z)
        box.dataset.angle = String(craft[0].getObjectByName('RudderUpper')?.rotation.y)
        box.dataset.shaft = String(craft[0].getObjectByName('Propeller')?.rotation.x)
        box.dataset.t = String(f.t)
        box.dataset.triangles = String(renderer.info.render.triangles)
        if (!rateStart) {
          rateStart = now
          draws = 0
        }
        if (++draws && now - rateStart > 1600) {
          const fps = (draws * 1000) / (now - rateStart)
          box.dataset.fps = fps.toFixed(1)
          slow = fps < 27 ? slow + 1 : 0
          if (quality === 'Auto' && slow >= 2 && level > 0) tune(level - 1)
          draws = 0
          rateStart = now
        }
      }
      const h = f.h * rad
      if (inspect) {
        // Keep the separated lens and propeller inside the initial framing.
        const zoom = explode && !isolate ? 0.82 : 1
        if (cam.zoom !== zoom) {
          cam.zoom = zoom
          cam.updateProjectionMatrix()
        }
        for (const { node, name, pos } of pieces) {
          node.visible = !isolate || part === name
          node.position.copy(pos)
          if (explode && name !== 'Hull') {
            const sign = ['Navigation', 'Science', 'Battery', 'Planes'].includes(name) ? -1 : 1
            node.position.add(
              offset.set(
                pos.x * 0.55,
                sign * (name === 'Battery' || name === 'Computer' ? 0.68 : 0.29),
                name === 'Motor' ? 0.33 : 0,
              ),
            )
          }
          if (isolate && name === part) node.position.set(0, 0, 0)
        }
        ctrl.update()
      } else if (ctrl.enabled) {
        target.copy(focus)
        if (follow) target.add(offset.set(0.419, 0.005, 0).applyAxisAngle(up, h))
        if (!init || (lastWidth !== box.clientWidth && follow)) {
          ctrl.target.copy(target)
          eye
            .set(0.46, 0.232, 0.86)
            .normalize()
            .multiplyScalar(Math.max(follow ? 1.31 : 3.52, 3.95 / cam.aspect))
            .applyAxisAngle(up, h)
          cam.position.copy(target).add(eye)
          init = true
          lastWidth = box.clientWidth
        } else if (!free) {
          eye.subVectors(cam.position, ctrl.target)
          if (follow) eye.applyAxisAngle(up, h - lastH)
          ctrl.target.copy(target)
          cam.position.copy(target).add(eye)
        } else if (keys.size) {
          cam.getWorldDirection(look)
          offset
            .copy(look)
            .cross(up)
            .normalize()
            .multiplyScalar(+keys.has('d') - +keys.has('a'))
          offset.addScaledVector(look, +keys.has('w') - +keys.has('s')).multiplyScalar(3 * dt)
          cam.position.add(offset)
          ctrl.target.add(offset)
        }
        lastH = h
        if (!free) {
          // Bound the orbit by geometric clearance. A fixed polar angle alone
          // allows a zoomed-out observer to dive through the terrain.
          const floor = -environment(c, -cam.position.z, cam.position.x, 0, f.t).seabed
          const offset =
            (floor + (c.cruise ? 0.6 : 0.9) - ctrl.target.y) / Math.max(ctrl.getDistance(), 0.01)
          ctrl.maxPolarAngle = Math.acos(T.MathUtils.clamp(offset, -1, 0.98))
        }
        ctrl.update()
        const floor = -environment(c, -cam.position.z, cam.position.x, 0, f.t).seabed
        const minHeight = floor + (free ? 0.09 : c.cruise ? 0.6 : 0.9)
        if (cam.position.y < minHeight) {
          cam.position.y = minHeight
          cam.lookAt(ctrl.target)
        }
        box.dataset.clearance = String(cam.position.y - floor)
      } else {
        target.copy(focus)
        eye.set(0, 0.001, Math.max(1.65, 4.26 / cam.aspect))
        if (camera === 'Vehicle camera') {
          eye.set(0.95, 0.025, 0)
          target.add(offset.set(5, 0, 0).applyAxisAngle(up, h))
        }
        if (camera === 'Top-down camera') eye.set(0.001, Math.max(3.2, f.z - 0.15), 0)
        if (camera === 'Surface camera') eye.set(1.8, f.z - 0.09, 1.9)
        eye.applyAxisAngle(up, h)
        cam.position.copy(focus).add(eye)
        cam.lookAt(target)
      }
      renderer.render(scene, cam)
      layers()
    }
    raf = requestAnimationFrame(frame)
    return () => {
      active = false
      cancelAnimationFrame(raf)
      resize.disconnect()
      ctrl.dispose()
      box.removeEventListener('pointerup', pick)
      box.removeEventListener('pointerdown', begin)
      el.onkeydown = el.onkeyup = el.onblur = null
      disposeFilm()
      lamps.dispose()
      dispose(scene)
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
      delete box.dataset.ready
    }
  }, [camera, c.site, c.cruise, c.pair, c.seed, c.visibility, inspect, quality, level, failed])
  return failed ? (
    <>
      <Chart {...props} />
      <span className="dlabel">2D fallback · WebGL unavailable</span>
    </>
  ) : (
    <>
      <div className="sea" ref={host} />
      <svg
        ref={overlay}
        style={{ visibility: inspect ? 'hidden' : 'visible' }}
        aria-hidden="true"
        className="seaTrack"
        strokeWidth="3"
        stroke="#19f4dc"
        fill="none"
      >
        <g strokeDasharray="7 8">
          <path id="wake" />
          <path id="wp-line" />
        </g>
        <path id="diamond" fill="#ffe531" stroke="none" />
        <path id="plan" strokeDasharray="3 6" stroke="#ffe531" />
        <path id="heading" />
        <path id="current" stroke="#adfa69" />
        <path id="coverage" stroke="#c2fffd" />
        <path id="fix" stroke="#ffe531" />
        <path id="dots" fill="white" />
      </svg>
    </>
  )
}
