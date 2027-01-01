import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { environment, random, rad, type Config } from './model'
import { forestFragment, forestVertex, sediment, vertex, water } from './light'
import type { Frame } from './engine'

export function lighting(renderer: T.WebGLRenderer, scene: T.Scene, level: number) {
  const room = level ? new RoomEnvironment() : null
  const generator = new T.PMREMGenerator(renderer)
  const reflection = room ? generator.fromScene(room, 0.025) : null
  scene.environment = reflection?.texture ?? null
  scene.environmentIntensity = 0.32
  room?.dispose()
  generator.dispose()
  const sun = new T.DirectionalLight(0xfff6d6, 2.23)
  const rim = new T.DirectionalLight(0xadeeff, 1.8)
  rim.position.set(-3, 5, -4)
  const fill = new T.HemisphereLight(0xe4fbff, 0x42789c, 1.06)
  scene.add(sun, rim, fill, sun.target)
  if (level >= 2) {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    sun.castShadow = true
    const size = level === 3 ? 2048 : 1024
    sun.shadow.mapSize.set(size, size)
    Object.assign(sun.shadow.camera, {
      left: -1.25,
      right: 1.25,
      top: 1.25,
      bottom: -1.25,
      near: 0.2,
      far: 12,
    })
    sun.shadow.normalBias = 0.002
    sun.shadow.bias = -0.0002
    sun.shadow.camera.updateProjectionMatrix()
  }
  return {
    set: (p: T.Vector3, t: number) => {
      sun.position.set(p.x + 1.8 + Math.sin(0.42 * t) * 0.2, p.y + 6, p.z + 1.35)
      sun.target.position.copy(p)
      const depth = Math.max(0, -p.y - 6.4)
      sun.color.setRGB(
        Math.exp(-0.102 * depth),
        0.923 * Math.exp(-0.032 * depth),
        0.68 * Math.exp(-0.011 * depth),
      )
      rim.intensity = 1.8 * Math.exp(-0.041 * depth)
      fill.intensity = 1.06 * Math.exp(-0.024 * depth)
      scene.environmentIntensity = 0.32 * Math.exp(-0.034 * depth)
      sun.intensity = 1.9 * Math.exp(Math.min(0, p.y + 5) * 0.041)
    },
    dispose: () => {
      sun.shadow.dispose()
      reflection?.dispose()
    },
  }
}
export function coatings(model: T.Object3D, level: number) {
  const rng = random(341),
    n = level > 1 ? 256 : 96,
    values = new Uint8Array(n * n * 4)
  for (let i = 0; i < values.length; i += 4) {
    values[i] = 123 + rng() * 10
    values[i + 1] = 123 + rng() * 10
    values[i + 2] = 255
    values[i + 3] = 255
  }
  const film = new T.DataTexture(values, n, n)
  film.wrapS = film.wrapT = T.RepeatWrapping
  film.magFilter = T.LinearFilter
  film.minFilter = T.LinearMipmapLinearFilter
  film.generateMipmaps = true
  film.needsUpdate = true
  const mask = film.clone(),
    rough = values.slice()
  for (let i = 1; i < rough.length; i += 4) rough[i] = 210 + 45 * rng()
  mask.source = new T.Source({ data: rough, width: n, height: n })
  mask.needsUpdate = true
  model.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const m = o.material as T.MeshStandardMaterial
    const isGlass = m.name === 'Clear acrylic'
    o.castShadow = !isGlass
    o.receiveShadow = true
    m.side = T.DoubleSide
    if (isGlass) {
      m.transparent = true
      m.depthWrite = false
      m.opacity = 0.31
      m.envMapIntensity = 2
    }
    if (level && ['Signal yellow enamel', 'Porcelain white', 'Brushed stainless'].includes(m.name)) {
      const p = o.geometry.attributes.position
      if (!o.geometry.attributes.uv) {
        const uv = new Float32Array(p.count * 2)
        for (let i = 0; i < p.count; i++) {
          uv[i * 2] = p.getX(i) * 2.8
          uv[i * 2 + 1] = Math.atan2(p.getY(i), p.getZ(i)) / Math.PI
        }
        o.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
      }
      m.normalMap = film
      m.roughnessMap = mask
      m.normalScale.setScalar(0.24)
    }
  })
  return () => {
    mask.dispose()
    film.dispose()
  }
}

export function reef(scene: T.Scene, c: Config, level: number) {
  const rng = random(c.seed),
    uniforms = {
      t: { value: 0 },
      surveyLight: { value: 0 },
      pitch: { value: 0 },
      drift: { value: c.current * 0.21 },
      clarity: { value: Math.max(2, c.visibility) },
      vessel: { value: new T.Vector3() },
      course: { value: new T.Vector2() },
    }
  const defines = level ? {} : { SIMPLE: 1 }
  const sky = new T.Mesh(
    new T.SphereGeometry(196, 24, 18),
    new T.ShaderMaterial({ side: T.BackSide, uniforms, vertexShader: vertex, fragmentShader: water }),
  )
  scene.add(sky)
  const floor = new T.PlaneGeometry(320, 320, 180, 180)
  floor.rotateX(-Math.PI * 0.5)
  const p = floor.attributes.position
  const ground = (x: number, z: number) => -environment(c, -z, x, 0, 0).seabed
  for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i)))
  const bottom = new T.Mesh(
    floor,
    new T.ShaderMaterial({ uniforms, defines, vertexShader: vertex, fragmentShader: sediment }),
  )
  scene.add(bottom)
  const stone = new T.IcosahedronGeometry(1, level > 1 ? 4 : 2)
  const loc = stone.attributes.position
  for (let i = 0; i < loc.count; i++) {
    const x = loc.getX(i),
      y = loc.getY(i),
      z = loc.getZ(i),
      d =
        1 +
        0.094 * Math.sin(17 * x + 9 * y) * Math.cos(13 * y + 22 * z) +
        0.071 * Math.cos(5 * x - 3 * z)
    loc.setXYZ(i, d * x, d * y, d * z)
  }
  stone.computeVertexNormals()
  const blade = new T.PlaneGeometry(1, 1, 2, level > 1 ? 18 : 9)
  const bp = blade.attributes.position
  for (let i = 0; i < bp.count; i++) {
    const h = bp.getY(i) + 0.5,
      w = bp.getX(i),
      width = 0.025 + 0.04 * Math.sin(Math.PI * h)
    bp.setXYZ(
      i,
      w * width * Math.cos(h * 9) + 0.063 * Math.sin(h * 6) * h,
      h,
      w * width * Math.sin(h * 9) + 0.022 * Math.sin(h * 17),
    )
  }
  blade.computeVertexNormals()
  const o = new T.Object3D()
  const islands = level === 3 ? 70 : level === 0 ? 22 : 30
  const per = level >= 2 ? 18 : 9
  const rocks = new T.InstancedMesh(
    stone,
    new T.ShaderMaterial({
      uniforms,
      defines,
      vertexShader: forestVertex,
      fragmentShader: forestFragment,
    }),
    islands * per,
  )
  const plants = new T.InstancedMesh(
    blade,
    new T.ShaderMaterial({
      uniforms,
      defines: { PLANT: 1 },
      side: T.DoubleSide,
      vertexShader: forestVertex,
      fragmentShader: forestFragment,
    }),
    islands * per,
  )
  scene.add(rocks, plants)
  // Tile a deterministic field about the nearest 12 m cell. Recycle instances at distant edges.
  const clusters = Array.from({ length: islands }, (_, i) => {
    const x = rng() * 12 - 6,
      z = rng() * 12 - 6
    const anchor =
      c.cruise && i < 5
        ? [
            [0.45, 1.48],
            [-0.06, -1.55],
            [-1.17, -2.42],
            [-1.52, 1.88],
            [1.55, 4.62],
          ][i]
        : [x, z]
    return anchor as [number, number]
  })
  let centerX = 1e4,
    centerZ = 1e4
  function populate(x: number, z: number) {
    const cx = Math.round(x / 1.5) * 1.5,
      cz = Math.round(z / 1.5) * 1.5
    if (cx === centerX && cz === centerZ) return
    centerX = cx
    centerZ = cz
    const rng = random(c.seed + 70)
    for (let i = 0; i < islands; i++) {
      const [u, v] = clusters[i]
      const X = u + Math.round((cx - u) / 12) * 12,
        Z = v + Math.round((cz - v) / 12) * 12
      for (let j = 0; j < per; j++) {
        const a = X + (rng() - 0.5) * 0.84,
          b = Z + (rng() - 0.5) * 0.95
        const h = (j < 2 ? 0.12 + rng() * 0.23 : 0.018 + rng() ** 3 * 0.14) * (c.cruise ? 1 : 2.7)
        const scale = c.cruise && Math.abs(X) < 1.1 ? 0.5 : 1
        o.position.set(a, ground(a, b) - h * 0.24, b)
        o.rotation.set(rng() * 0.51, rng() * 6, rng() * 0.43)
        o.scale.set(h * 1.25, h * 0.75 * scale, h)
        o.updateMatrix()
        rocks.setMatrixAt(i * per + j, o.matrix)
        const d = 0.055 + (j < 4 ? 0.84 : 0.34) * rng()
        o.position.set(a, ground(a, b) - 0.01, b)
        o.scale.set(d * 2, d * scale, d)
        o.rotation.set(0.55 * rng() - 0.28, rng() * 6, 0.65 * rng() - 0.325)
        o.updateMatrix()
        plants.setMatrixAt(i * per + j, o.matrix)
      }
    }
    rocks.instanceMatrix.needsUpdate = plants.instanceMatrix.needsUpdate = true
    rocks.frustumCulled = plants.frustumCulled = false
  }
  const cloud = new T.BufferGeometry(),
    count = [500, 1600, 3600, 5200][level]
  cloud.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 3 * count }, () => rng() * 14 - 7),
      3,
    ),
  )
  const motes = new T.Points(
    cloud,
    new T.PointsMaterial({
      color: 0xb4faff,
      size: 0.009,
      opacity: 0.39,
      transparent: true,
      depthWrite: false,
    }),
  )
  scene.add(motes)
  return (f: Frame, pos: T.Vector3) => {
    uniforms.t.value = f.t
    uniforms.surveyLight.value = f.lights ?? 0.65
    uniforms.pitch.value = f.pitch * rad
    uniforms.vessel.value.copy(pos)
    uniforms.course.value.set(Math.cos(f.h * rad), -Math.sin(f.h * rad))
    sky.position.copy(pos)
    motes.position.set(
      Math.round(pos.x / 5) * 5,
      pos.y + 0.1 * Math.sin(f.t * 0.4),
      Math.round(pos.z / 5) * 5,
    )
    populate(pos.x, pos.z)
  }
}
