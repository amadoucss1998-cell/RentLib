// The cutaway Monrovia apartment on the home page. Everything is built from code, so there is no model to download.
// Shapes that share a material are merged, which keeps it to a few dozen draw calls.
import {
  ACESFilmicToneMapping, BoxGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, BufferGeometry,
  HemisphereLight, Mesh, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera, PMREMGenerator, PointLight, Scene, SphereGeometry,
  SRGBColorSpace, WebGLRenderer, Matrix4, Euler, Quaternion, Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

const MATS = {
  wall: ['#F3E9D8', 0.95], cap: ['#0B5D4B', 0.7], slab: ['#D9CBB4', 0.9], tile: ['#EADFCC', 0.35], grout: ['#CDBFA8', 0.8],
  wood: ['#8A5430', 0.55], darkwood: ['#5B3420', 0.5], floorwood: ['#B9824F', 0.55], sofa: ['#2F7F6B', 0.9], cushion: ['#F2A93B', 0.9],
  rug: ['#D8643A', 1], rugline: ['#F6E3BF', 1], white: ['#FBF8F1', 0.6], linen: ['#FFFDF7', 0.95], indigo: ['#26376F', 0.95],
  granite: ['#3A3835', 0.25], steel: ['#C6CBCB', 0.25, 0.8], black: ['#1B1E1D', 0.35], bath: ['#8FC1C4', 0.35], leaf: ['#2E7D46', 0.8],
  leaf2: ['#4E9B4E', 0.8], trunk: ['#8D6B4A', 0.95], grass: ['#477A3F', 1], path: ['#CDBB9C', 1], pot: ['#C4613A', 0.85], tank: ['#23282A', 0.5],
  curtain: ['#F6D9A0', 0.95],
}

function builder() {
  const buckets = {}
  const m = new Matrix4(), q = new Quaternion(), one = new Vector3(1, 1, 1)
  const add = (mat, geo, x, y, z, r = [0, 0, 0]) => {
    const g = geo.index ? geo.toNonIndexed() : geo
    m.compose(new Vector3(x, y, z), q.setFromEuler(new Euler(...r)), one)
    g.applyMatrix4(m)
    g.deleteAttribute('uv')
    ;(buckets[mat] ||= []).push(g)
  }
  return {
    add,
    // y is the underside, so furniture is placed by where it stands
    box: (mat, w, h, d, x, y, z, r) => add(mat, new BoxGeometry(w, h, d), x, y + h / 2, z, r),
    soft: (mat, w, h, d, x, y, z, rad = 0.08, r) => add(mat, new RoundedBoxGeometry(w, h, d, 2, Math.min(rad, w / 2.1, h / 2.1, d / 2.1)), x, y + h / 2, z, r),
    cyl: (mat, r1, r2, h, x, y, z, seg = 16, r) => add(mat, new CylinderGeometry(r1, r2, h, seg), x, y + h / 2, z, r),
    ball: (mat, r, x, y, z) => add(mat, new SphereGeometry(r, 16, 12), x, y, z),
    build(scene) {
      for (const [name, list] of Object.entries(buckets)) {
        const [color, roughness, metalness = 0] = MATS[name]
        const mesh = new Mesh(mergeGeometries(list), new MeshStandardMaterial({ color, roughness, metalness, side: name.startsWith('leaf') ? DoubleSide : undefined }))
        mesh.castShadow = !['grass', 'tile', 'grout', 'path', 'bath', 'floorwood'].includes(name)
        mesh.receiveShadow = true
        scene.add(mesh)
      }
    },
  }
}

// One drooping palm leaf, pointing along +x
function frond(len, width, droop) {
  const pos = [], n = 7
  const pt = (i, side) => {
    const t = i / n, w = width * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) * side
    return [len * t, Math.sin(t * 1.5) * 0.35 - droop * t * t - Math.abs(w) * 0.55, w]
  }
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const a = pt(i, 0), b = pt(i + 1, 0), c = pt(i, s), d = pt(i + 1, s)
    pos.push(...a, ...b, ...d, ...a, ...d, ...c)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  g.setAttribute('uv', new Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2))
  return g
}

function palm(b, x, z, h, lean, turn) {
  const steps = 9
  let tx = x, ty = 0
  for (let i = 0; i < steps; i++) {
    const t = i / steps
    tx = x + lean * t * t
    ty = h * t
    b.cyl('trunk', 0.13 - t * 0.05, 0.16 - t * 0.05, h / steps + 0.05, tx, ty, z, 8, [0, 0, -lean * t * 0.25])
  }
  ty = h
  for (let i = 0; i < 11; i++) b.add(i % 2 ? 'leaf' : 'leaf2', frond(1.9 + (i % 3) * 0.2, 0.26, 1.1 + (i % 2) * 0.5), tx, ty, z, [0, turn + (i * Math.PI * 2) / 11, 0])
  for (let i = 0; i < 3; i++) b.ball('trunk', 0.12, tx + Math.cos(i * 2.1) * 0.16, ty - 0.12, z + Math.sin(i * 2.1) * 0.16)
}

function plant(b, x, y, z, s = 1) {
  b.cyl('pot', 0.2 * s, 0.14 * s, 0.32 * s, x, y, z, 14)
  for (let i = 0; i < 8; i++) b.add(i % 2 ? 'leaf' : 'leaf2', frond(0.55 * s, 0.1 * s, 0.25 * s), x, y + 0.3 * s, z, [0, (i * Math.PI) / 4, 0.9 - (i % 2) * 0.4])
}

function furnish(b, glow) {
  // ground and building
  b.cyl('grass', 7.9, 7.9, 0.18, 0, -0.58, 0.2, 80); b.cyl('path', 7.9, 7.5, 0.35, 0, -0.93, 0.2, 80)
  for (let i = 0; i < 4; i++) b.soft('path', 1.0, 0.1, 0.7, 1.35 + i * 0.12, -0.44, 4.35 + i * 0.86, 0.04, [0, 0.12 * (i % 2 ? 1 : -1), 0])
  b.box('slab', 10.5, 0.4, 7.5, 0, -0.4, 0)
  b.box('slab', 5.6, 0.3, 1.7, -2.2, -0.3, 4.55)
  // floors: big tiles in the living side, wood in the bedroom, blue in the bathroom
  b.box('grout', 5.8, 0.02, 7, -2.1, 0, 0)
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) b.box('tile', 0.93, 0.02, 0.96, -4.52 + i * 0.967, 0.015, -3 + j)
  for (let i = 0; i < 11; i++) b.box('floorwood', 0.355, 0.035, 4.1, 1.0 + i * 0.376, 0, -1.45)
  b.box('bath', 4.2, 0.035, 2.9, 2.9, 0, 2.05)

  // walls: tall at the back and left, cut low where we look in
  const wall = (w, h, d, x, z, y = 0) => { b.box('wall', w, h, d, x, y, z); b.box('cap', w + 0.02, 0.06, d + 0.02, x, y + h, z) }
  const T = 0.18, H = 2.7
  b.box('wall', 10.2, 1.0, T, 0, 0, -3.5); b.box('wall', 10.2, 0.45, T, 0, 2.25, -3.5); b.box('cap', 10.22, 0.06, T + 0.02, 0, H, -3.5)
  for (const [x, w] of [[-4.55, 1.1], [-1.15, 3.1], [1.9, 1.6], [4.6, 1.0]]) b.box('wall', w, 1.25, T, x, 1.0, -3.5)
  b.box('wall', T, 0.8, 7, -5, 0, 0); b.box('wall', T, 0.4, 7, -5, 2.3, 0); b.box('cap', T + 0.02, 0.06, 7.2, -5, H, 0)
  for (const [z, d] of [[-2.75, 1.5], [0, 0.7], [3.0, 1.0]]) b.box('wall', T, 1.5, d, -5, 0.8, z)
  wall(T, 0.95, 2.6, 0.8, -2.2); wall(T, 0.95, 1.2, 0.8, 1.05); wall(T, 0.95, 0.8, 0.8, 3.1)
  wall(4.2, 0.95, T, 2.9, 0.6)
  wall(T, 0.5, 7, 5, 0); wall(4.2, 0.5, T, 2.9, 3.5); wall(1.2, 0.5, T, -4.4, 3.5); wall(1.2, 0.5, T, 0.2, 3.5)

  // windows, frames and burglar bars
  for (const [x, w] of [[-3.35, 1.3], [0.75, 0.7], [3.4, 1.4]]) {
    glow('glass', w, 1.25, 0.03, x, 1.0, -3.5)
    for (const k of [-0.5, 0, 0.5]) b.box('white', 0.05, 1.25, 0.1, x + k * w, 1.0, -3.46)
    b.box('white', w + 0.1, 0.06, 0.2, x, 0.97, -3.42)
  }
  for (const z of [-1.17, 1.42]) {
    glow('glass', 0.03, 1.5, z < 0 ? 1.65 : 2.1, -5, 0.8, z)
    for (const k of [-0.5, 0, 0.5]) b.box('white', 0.1, 1.5, 0.05, -4.95, 0.8, z + k * (z < 0 ? 1.65 : 2.1))
  }
  for (let i = 0; i < 6; i++) { b.soft('curtain', 0.1, 1.95, 0.13, -4.8, 0.55, 0.12 + i * 0.09, 0.05); b.soft('curtain', 0.1, 1.95, 0.13, -4.8, 0.55, 2.3 + i * 0.09, 0.05) }

  // kitchen along the back wall
  b.box('white', 3.3, 0.86, 0.62, -1.5, 0.02, -3.08); b.box('granite', 3.4, 0.06, 0.68, -1.5, 0.88, -3.06)
  for (let i = 0; i < 6; i++) { b.box('grout', 0.02, 0.7, 0.02, -2.6 + i * 0.44, 0.1, -2.76); b.box('steel', 0.03, 0.16, 0.03, -2.68 + i * 0.44, 0.6, -2.75) }
  for (const x of [-2.6, -0.45]) { b.box('white', 0.95, 0.72, 0.36, x, 1.6, -3.22); b.box('steel', 0.03, 0.14, 0.03, x + 0.05, 1.65, -3.03) }
  b.box('steel', 0.8, 0.14, 0.42, -1.5, 1.65, -3.2); b.box('steel', 0.3, 0.75, 0.25, -1.5, 1.78, -3.28)
  b.box('black', 0.74, 0.025, 0.5, -1.5, 0.94, -3.06)
  for (const [x, z] of [[-1.68, -3.17], [-1.32, -3.17], [-1.68, -2.95], [-1.32, -2.95]]) b.cyl('steel', 0.08, 0.08, 0.03, x, 0.96, z, 14)
  b.box('steel', 0.62, 0.02, 0.4, -2.65, 0.945, -3.05); b.cyl('steel', 0.02, 0.02, 0.28, -2.65, 0.95, -3.27, 8)
  b.soft('steel', 0.78, 1.8, 0.7, -4.45, 0.02, -3.03, 0.05); b.box('black', 0.8, 0.02, 0.72, -4.45, 1.18, -3.03); b.box('black', 0.03, 0.4, 0.04, -4.15, 1.28, -2.66)
  // island and stools
  b.box('darkwood', 2.1, 0.84, 0.7, -2.1, 0.02, -1.35); b.box('granite', 2.4, 0.07, 0.9, -2.1, 0.86, -1.35)
  for (const x of [-2.85, -2.1, -1.35]) { b.cyl('wood', 0.19, 0.17, 0.06, x, 0.62, -0.62, 18); b.cyl('steel', 0.03, 0.03, 0.6, x, 0.02, -0.62, 8); b.cyl('steel', 0.16, 0.17, 0.03, x, 0.02, -0.62, 18) }
  b.cyl('white', 0.2, 0.12, 0.09, -2.6, 0.93, -1.35, 18)
  for (const [x, z] of [[-2.65, -1.38], [-2.55, -1.3], [-2.58, -1.42]]) b.ball('cushion', 0.07, x, 1.05, z)

  // living room
  b.box('rug', 3.1, 0.03, 2.1, -2.5, 0.035, 1.85); for (const z of [1.0, 1.25, 2.45, 2.7]) b.box('rugline', 3.1, 0.035, 0.07, -2.5, 0.035, z)
  b.soft('sofa', 2.5, 0.32, 0.95, -2.5, 0.16, 0.55, 0.1); b.soft('sofa', 2.5, 0.62, 0.28, -2.5, 0.3, 0.2, 0.12)
  for (const x of [-3.72, -1.28]) b.soft('sofa', 0.26, 0.52, 0.95, x, 0.16, 0.55, 0.1)
  for (const x of [-3.05, -1.95]) b.soft('sofa', 1.03, 0.17, 0.68, x, 0.44, 0.66, 0.07)
  b.soft('cushion', 0.42, 0.4, 0.14, -3.3, 0.6, 0.45, 0.06, [-0.25, 0.2, 0.1]); b.soft('linen', 0.42, 0.4, 0.14, -1.75, 0.6, 0.45, 0.06, [-0.25, -0.2, -0.08])
  b.soft('wood', 1.25, 0.08, 0.62, -2.5, 0.38, 1.85, 0.04); for (const [x, z] of [[-3.0, 1.62], [-2.0, 1.62], [-3.0, 2.08], [-2.0, 2.08]]) b.cyl('darkwood', 0.03, 0.02, 0.35, x, 0.05, z, 8)
  b.box('indigo', 0.3, 0.04, 0.22, -2.75, 0.46, 1.8, [0, 0.3, 0]); b.cyl('white', 0.06, 0.05, 0.1, -2.2, 0.46, 1.95, 12)
  b.soft('cushion', 0.78, 0.3, 0.8, -0.2, 0.2, 1.95, 0.1); b.soft('cushion', 0.2, 0.7, 0.8, 0.16, 0.22, 1.95, 0.09); for (const z of [1.52, 2.38]) b.soft('cushion', 0.7, 0.44, 0.14, -0.16, 0.2, z, 0.06)
  plant(b, -4.5, 0.03, 3.05, 1.5); plant(b, 0.3, 0.03, -3.05, 1.1)
  b.cyl('steel', 0.02, 0.02, 1.5, -4.45, 0.03, 0.35, 8); b.cyl('steel', 0.15, 0.17, 0.03, -4.45, 0.03, 0.35, 18)

  // bedroom
  b.soft('darkwood', 2.05, 1.15, 0.12, 2.6, 0.03, -3.3, 0.05); b.soft('darkwood', 1.95, 0.24, 2.3, 2.6, 0.12, -2.15, 0.05)
  b.soft('linen', 1.85, 0.26, 2.2, 2.6, 0.34, -2.15, 0.1); for (const x of [2.15, 3.05]) b.soft('white', 0.72, 0.2, 0.45, x, 0.56, -2.95, 0.09, [0.25, 0, 0])
  b.soft('indigo', 1.93, 0.05, 0.75, 2.6, 0.585, -1.5, 0.02); for (const z of [-1.78, -1.5, -1.22]) b.box('rugline', 1.94, 0.056, 0.03, 2.6, 0.585, z)
  for (const x of [1.28, 3.92]) { b.soft('wood', 0.5, 0.5, 0.42, x, 0.03, -3.12, 0.03); b.cyl('white', 0.05, 0.07, 0.16, x, 0.53, -3.12, 12) }
  b.box('wood', 0.6, 1.9, 1.5, 4.55, 0.03, -0.55); b.box('darkwood', 0.02, 1.8, 0.02, 4.24, 0.08, -0.55); for (const z of [-0.65, -0.45]) b.box('steel', 0.03, 0.25, 0.03, 4.23, 0.9, z)
  b.box('rug', 1.5, 0.02, 0.9, 2.6, 0.035, -0.35)

  // bathroom
  b.soft('white', 0.42, 0.4, 0.55, 1.6, 0.03, 1.15, 0.12); b.soft('white', 0.5, 0.42, 0.2, 1.6, 0.4, 0.83, 0.05)
  b.box('wood', 1.0, 0.72, 0.5, 2.9, 0.03, 0.98); b.box('white', 1.05, 0.07, 0.55, 2.9, 0.75, 0.98); b.cyl('steel', 0.02, 0.02, 0.2, 2.9, 0.82, 0.8, 8)
  b.box('white', 1.35, 0.08, 1.5, 4.25, 0.03, 1.5); glow('shower', 0.03, 1.25, 1.5, 3.58, 0.1, 1.5); b.cyl('steel', 0.02, 0.02, 1.7, 4.8, 0.1, 1.5, 8); b.cyl('steel', 0.14, 0.14, 0.03, 4.6, 1.75, 1.5, 16)
  plant(b, 1.3, 0.03, 3.05, 0.9)

  // porch
  for (let i = 0; i < 12; i++) b.box('floorwood', 0.43, 0.03, 1.6, -4.75 + i * 0.465, 0, 4.55)
  for (let i = 0; i < 14; i++) b.box('white', 0.05, 0.62, 0.05, -4.9 + i * 0.41, 0.02, 5.32)
  b.box('cap', 5.5, 0.07, 0.1, -2.2, 0.64, 5.32)
  b.soft('wood', 0.62, 0.08, 0.6, -3.7, 0.36, 4.5, 0.03, [0, 0.5, 0]); b.soft('wood', 0.62, 0.6, 0.07, -3.84, 0.42, 4.24, 0.03, [-0.15, 0.5, 0]); b.soft('cushion', 0.52, 0.09, 0.5, -3.7, 0.44, 4.5, 0.04, [0, 0.5, 0])
  for (const [x, z] of [[-3.95, 4.4], [-3.5, 4.2], [-3.85, 4.75], [-3.42, 4.6]]) b.cyl('darkwood', 0.03, 0.03, 0.36, x, 0.02, z, 8)
  plant(b, -0.1, 0.02, 4.75, 1.3); plant(b, -4.6, 0.02, 4.95, 0.9)

  // yard: water tank on its stand, palms
  for (const [x, z] of [[5.75, -2.95], [6.55, -2.95], [5.75, -2.15], [6.55, -2.15]]) b.box('slab', 0.12, 1.5, 0.12, x, -0.4, z)
  b.box('slab', 1.15, 0.1, 1.15, 6.15, 1.1, -2.55); b.cyl('tank', 0.52, 0.52, 1.05, 6.15, 1.2, -2.55, 28); b.cyl('tank', 0.2, 0.5, 0.18, 6.15, 2.25, -2.55, 28)
  for (const y of [1.4, 1.7, 2.0]) b.cyl('black', 0.54, 0.54, 0.04, 6.15, y, -2.55, 28)
  palm(b, -6.1, -2.6, 4.6, 0.9, 0.2); palm(b, 4.6, -4.9, 3.9, 0.5, 0.7); palm(b, -6.5, 2.2, 3.1, -0.3, 1.1)
}

const REST = 0.62 // resting angle in radians, looking in from the front right
const SWING = 0.5
const FOV = 32

export function createApartment(canvas, { still = false, onReady } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: still, powerPreference: 'low-power' })
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04)
  scene.environment = env.texture
  scene.environmentIntensity = 0.42
  scene.add(new HemisphereLight('#FFF1D6', '#3E6B4C', 0.55))
  const sun = new DirectionalLight('#FFD39A', 3.1)
  sun.position.set(-6.5, 9.5, 8)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 })
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.03
  scene.add(sun)

  const b = builder()
  const glass = new MeshStandardMaterial({ color: '#CFE9EC', roughness: 0.05, transparent: true, opacity: 0.32, depthWrite: false })
  furnish(b, (kind, w, h, d, x, y, z) => { const g = new Mesh(new BoxGeometry(w, h, d), glass); g.position.set(x, y + h / 2, z); scene.add(g) })
  b.build(scene)

  // lamps
  const bulb = new MeshStandardMaterial({ color: '#FFE2A8', emissive: new Color('#FFC466'), emissiveIntensity: 1.9 })
  const lamp = (x, y, z, r, h, power) => {
    const s = new Mesh(new CylinderGeometry(r * 0.7, r, h, 20), bulb)
    s.position.set(x, y, z); scene.add(s)
    if (power) { const l = new PointLight('#FFB65C', power, 5, 1.8); l.position.set(x, y + 0.1, z + 0.15); scene.add(l) }
  }
  lamp(1.28, 0.83, -3.12, 0.15, 0.24, 3.5); lamp(3.92, 0.83, -3.12, 0.15, 0.24, 3.5); lamp(-4.45, 1.62, 0.35, 0.22, 0.32, 6)

  const camera = new PerspectiveCamera(FOV, 1, 1, 80)
  let angle = REST, target = REST, tilt = 0.6, dragging = false, lastX = 0, idleAt = 0, raf = 0, visible = true, first = true, dead = false
  const place = () => {
    const R = 26.5
    camera.position.set(Math.sin(angle) * Math.cos(tilt) * R, Math.sin(tilt) * R + 0.8, Math.cos(angle) * Math.cos(tilt) * R)
    camera.lookAt(0, 0.55, 0.1)
  }
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // keep the whole yard in view on narrow screens
    camera.fov = Math.min(60, (2 * Math.atan(Math.tan((FOV * Math.PI) / 360) * Math.max(1, 1.25 / camera.aspect)) * 180) / Math.PI)
    camera.updateProjectionMatrix()
  }
  const draw = () => {
    place(); renderer.render(scene, camera)
    renderer.shadowMap.autoUpdate = false // nothing in the scene moves, only the camera
    if (first) { first = false; onReady?.() }
  }
  const loop = (t) => {
    raf = 0
    if (dead || !visible || document.hidden) return
    if (!dragging && t > idleAt) target = REST + Math.sin((t - idleAt) / 5200) * SWING * 0.7 * Math.min(1, (t - idleAt) / 3000)
    angle += (target - angle) * (dragging ? 0.25 : 0.04)
    draw()
    raf = requestAnimationFrame(loop)
  }
  const wake = () => { if (!raf && !dead && !still) raf = requestAnimationFrame(loop) }

  const down = (e) => { dragging = true; lastX = e.clientX; canvas.setPointerCapture?.(e.pointerId) }
  const move = (e) => {
    if (!dragging) return
    target = Math.max(REST - 1.0, Math.min(REST + 0.75, target - (e.clientX - lastX) * 0.007)); lastX = e.clientX
  }
  const up = () => { if (dragging) { dragging = false; idleAt = performance.now() + 2500 } }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up)
  const ro = new ResizeObserver(() => { resize(); if (still) draw() })
  ro.observe(canvas)
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) wake() })
  io.observe(canvas)
  document.addEventListener('visibilitychange', wake)

  resize()
  idleAt = performance.now() + 1200
  if (still) draw(); else wake()
  return {
    info: () => ({ ...renderer.info.render }),
    setAngle(a, t = tilt) { angle = target = a; tilt = t; draw() },
    dispose() {
      dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', wake)
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up)
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.() })
      env.dispose(); pmrem.dispose(); renderer.dispose()
    },
  }
}
