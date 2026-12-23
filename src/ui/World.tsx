import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import * as THREE from 'three'
import { ladder } from '../data/current'
import { rungOf, rungs } from '../data/rungs'
import { climb, isKnown, type Progress } from '../engine/progress'
import { bus, now, send, useStill, view } from '../store'
import { AT, FIGURE, LAST, PAGE, RADIUS, RISE, TURN } from './places'
import { Landscape, Sentence, Swarm } from './Swarm'

const angle = (i: number) => i * TURN
const spot = (i: number) => new THREE.Vector3(Math.sin(angle(i)) * RADIUS, i * RISE, Math.cos(angle(i)) * RADIUS)

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, step: number) {
  let line = ''
  for (const word of text.split(' ')) {
    if (line && g.measureText(`${line} ${word}`).width > width) { g.fillText(line, x, y); y += step; line = word } else line = line ? `${line} ${word}` : word
  }
  g.fillText(line, x, y)
  return y + step
}
const plain = (s: string) => s.replace(/[$\\{}]|\*\*/g, '') // the sheets are drawn, so they can't show LaTeX
function drawSheet(i: number) {
  const c = ladder.get(rungs[i]!), top = i === LAST, el = document.createElement('canvas')
  el.width = 512; el.height = 680
  const g = el.getContext('2d')!
  g.fillStyle = '#fbf4e6'; g.fillRect(0, 0, 512, 680)
  for (let n = 0; n < 1400; n++) { g.fillStyle = `rgba(90,60,30,${Math.random() * 0.045})`; g.fillRect(Math.random() * 512, Math.random() * 680, 1 + Math.random() * 7, 1) }
  g.fillStyle = '#14262a'
  g.font = '700 58px "Bricolage Grotesque Variable"'
  let y = wrap(g, plain(c.title), 44, 104, 430, 60)
  g.font = `400 ${top ? 32 : 44}px "Atkinson Hyperlegible Next Variable"`
  y = wrap(g, plain(c.formula), 44, y + (top ? 14 : 34), 430, 52)
  if (top) { // the shape of a real first page
    g.fillStyle = 'rgba(20,38,42,.2)'
    for (let r = 0; r < 14; r++) for (const x of [44, 268]) g.fillRect(x, y + 24 + r * 20, r === 13 ? 120 : 200, 7)
  } else {
    g.fillStyle = '#c8461c'; g.fillRect(44, 500, 56, 6)
    g.fillStyle = '#34484c'; g.font = '400 31px "Atkinson Hyperlegible Next Variable"'
    wrap(g, plain(c.line), 44, 552, 430, 39)
  }
  const t = new THREE.CanvasTexture(el)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}

type Look = 'plain' | 'known' | 'missing' | 'next'
function Sheet({ i, look, still, onPick }: { i: number; look: Look; still: boolean; onPick?: (id: string) => void }) {
  const top = i === LAST, group = useRef<THREE.Group>(null), hover = useRef(0), [over, setOver] = useState(false)
  const uniforms = useMemo(() => ({ uTime: { value: i * 1.7 }, uCurl: { value: 0.16 }, uDim: { value: 0 }, uWarm: { value: 0 } }), [i])
  const { geometry, material } = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: drawSheet(i), roughness: 0.92, side: THREE.DoubleSide })
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, uniforms)
      s.vertexShader = `uniform float uTime; uniform float uCurl;\n${s.vertexShader}`
        .replace('#include <beginnormal_vertex>', `
          float kx = position.x * position.x, wave = uTime * 0.9 + position.y * 1.6;
          vec3 objectNormal = normalize(vec3(2.0 * uCurl * position.x, -0.05 * cos(wave) - uCurl * 0.5 * position.y, 1.0));`)
        .replace('#include <begin_vertex>', `
          vec3 transformed = position;
          transformed.z += -uCurl * kx + 0.035 * sin(wave) + uCurl * 0.25 * position.y * position.y;`)
      s.fragmentShader = `uniform float uDim; uniform float uWarm;\n${s.fragmentShader}`
        .replace('#include <map_fragment>', `#include <map_fragment>
          if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.86, 0.79, 0.67);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.23, 0.40, 0.44), uDim);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          vec2 e = min(vMapUv, 1.0 - vMapUv);
          float rim = 1.0 - smoothstep(0.0, 0.045, min(e.x, e.y));
          totalEmissiveRadiance += vec3(1.5, 0.48, 0.16) * rim * uWarm;`)
    }
    m.customProgramCacheKey = () => 'paper-sheet'
    return { geometry: new THREE.PlaneGeometry(1.5, 2, 24, 24), material: m }
  }, [i, uniforms])
  useEffect(() => () => { geometry.dispose(); material.map?.dispose(); material.dispose() }, [geometry, material])
  useEffect(() => {
    document.body.style.cursor = over && onPick ? 'pointer' : ''
    return () => { document.body.style.cursor = '' }
  }, [over, onPick])
  const p = useMemo(() => spot(i), [i])
  const size = top ? 1.35 : 1
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), k = still ? 1 : 1 - Math.exp(-dt * 5)
    if (!still) uniforms.uTime.value += dt
    hover.current += ((over ? 1 : 0) - hover.current) * k
    uniforms.uDim.value += ((look === 'missing' ? 1 - hover.current * 0.6 : 0) - uniforms.uDim.value) * k
    uniforms.uWarm.value += ((look === 'next' ? 1 : 0) - uniforms.uWarm.value) * k
    uniforms.uCurl.value = 0.16 - hover.current * 0.13
    if (group.current) { const near = Math.max(0, 1 - Math.abs(now.stage - 1) * 1.7); group.current.visible = near > 0.01; group.current.scale.setScalar(size * THREE.MathUtils.smoothstep(near, 0.05, 0.6)) }
    if (group.current && !still) {
      group.current.position.y = p.y + Math.sin(uniforms.uTime.value * 0.6) * 0.05
      group.current.rotation.z = Math.sin(uniforms.uTime.value * 0.43) * 0.03 + (i % 2 ? 0.05 : -0.05)
    }
  })
  return (
    <group ref={group} position={p} rotation={[0, angle(i), i % 2 ? 0.05 : -0.05]}>
      <mesh geometry={geometry} material={material}
        onPointerOver={onPick && (e => { if (Math.abs(now.stage - 1) > 0.4) return; e.stopPropagation(); setOver(true); send('touch', rungs[i]) })} onPointerOut={onPick && (() => { setOver(false); send('touch', null) })}
        onClick={onPick && (e => { if (Math.abs(now.stage - 1) > 0.4) return; e.stopPropagation(); onPick(rungs[i]!) })} />
    </group>
  )
}

function Threads({ progress, focus, under }: { progress: Progress; focus?: string; under?: Set<string> }) {
  const root = useRef<THREE.Group>(null)
  useFrame(() => { if (root.current) root.current.visible = Math.abs(now.stage - 1) < 0.3 })
  const threads = useMemo(() => ladder.concepts.flatMap(c => c.needs.map(n => {
    const a = spot(rungOf(n.id)), b = spot(rungOf(c.id)), mid = a.clone().add(b).multiplyScalar(0.5)
    mid.x *= 0.25; mid.z *= 0.25
    return { from: n.id, to: c.id, points: new THREE.QuadraticBezierCurve3(a, mid, b).getPoints(28) }
  })), [])
  return <group ref={root}>{threads.map(t => {
    const lit = under ? under.has(t.from) && (under.has(t.to) || t.to === focus) : t.to === focus || t.from === focus, known = isKnown(progress, t.from)
    return <Line key={t.from + t.to} points={t.points} lineWidth={lit ? 2.6 : 1.1} transparent opacity={lit ? 1 : known ? 0.6 : 0.24} color={lit ? '#ff7a48' : known ? '#ffd9a0' : '#9fc4c4'} />
  })}</group>
}

// Bottom and top colour of the sky in each scene.
const moods = [['#0a2a33', '#04121a'], ['#12454f', '#062530'], ['#4a1f4d', '#160a22'], ['#5a2415', '#170908'], ['#5a2415', '#170908']].map(m => m.map(c => new THREE.Color(c).convertLinearToSRGB()))
const tones = [['#12454f', '#062530'], ['#4a1f4d', '#160a22'], ['#5a2415', '#170908'], ['#1f3a63', '#0a1226'], ['#4f4212', '#181206'], ['#0f4a3c', '#04201b']].map(m => m.map(c => new THREE.Color(c).convertLinearToSRGB())), low = tones[0]![0]!.clone(), high = tones[0]![1]!.clone()
function Sky() {
  const mat = useRef<THREE.ShaderMaterial>(null), { size } = useThree()
  const uniforms = useMemo(() => ({ uUp: { value: 0 }, uRatio: { value: 1 }, uTime: { value: 0 }, uLow: { value: new THREE.Color() }, uHigh: { value: new THREE.Color() } }), [])
  const still = useStill()
  useFrame((_, dt) => {
    const u = mat.current?.uniforms; if (!u) return // the renderer keeps its own copy, so write to that one
    const s = now.stage, tone = tones[view.mood % tones.length]!, ease = still ? 1 : 1 - Math.exp(-dt * 2), a = Math.min(3, Math.floor(s)), f = THREE.MathUtils.smoothstep(s - a, 0.15, 0.85)
    u.uLow!.value.copy(moods[a]![0]!).lerp(moods[a + 1]![0]!, f); u.uHigh!.value.copy(moods[a]![1]!).lerp(moods[a + 1]![1]!, f)
    low.lerp(tone[0]!, ease); high.lerp(tone[1]!, ease); u.uLow!.value.lerp(low, now.figure); u.uHigh!.value.lerp(high, now.figure)
    u.uUp!.value = (1 - now.figure) * (s > 3 ? s - 3 : Math.abs(s - 1) < 0.02 ? THREE.MathUtils.smoothstep(now.rung, LAST - 2.2, LAST) : 0); u.uRatio!.value = size.width / size.height; if (!still) u.uTime!.value += Math.min(dt, 0.05)
  })
  return (
    <mesh frustumCulled={false} renderOrder={-10}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial ref={mat} uniforms={uniforms} depthWrite={false} depthTest={false}
        vertexShader="varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }"
        fragmentShader={`
          varying vec2 vUv; uniform float uUp; uniform float uRatio; uniform float uTime; uniform vec3 uLow; uniform vec3 uHigh;
          float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
            return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
          float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i=0;i<4;i++){ v += a*noise(p); p = p*2.03+7.1; a *= 0.5; } return v; }
          void main(){
            float dawn = smoothstep(0.35, 0.95, uUp);
            vec3 night = mix(uLow, uHigh, smoothstep(-0.1, 0.95, vUv.y));
            vec3 day = mix(vec3(0.965,0.560,0.330), vec3(0.985,0.905,0.780), smoothstep(-0.15, 0.62, vUv.y));
            vec3 c = mix(night, day, dawn);
            vec2 p = vec2(vUv.x * uRatio, vUv.y);
            float mist = fbm(p * vec2(1.3, 2.6) + vec2(uTime * 0.012, uUp * 2.0));
            c += (mist - 0.45) * mix(uLow*0.55, vec3(0.10,0.07,0.05), dawn);
            float sun = exp(-3.2 * distance(p, vec2(uRatio * 0.72, 0.12 + 0.35 * dawn)));
            c += vec3(1.0,0.52,0.26) * sun * smoothstep(0.1, 0.9, uUp) * 0.34;
            c += (hash(gl_FragCoord.xy) - 0.5) * 0.012;
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`} />
    </mesh>
  )
}

function Dust({ count }: { count: number }) {
  const still = useStill(), mat = useRef<THREE.ShaderMaterial>(null), uniforms = useMemo(() => ({ uTime: { value: 0 } }), [])
  const pos = useMemo(() => {
    const a = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) { const r = 1 + Math.random() * 7, t = Math.random() * 6.283; a.set([Math.sin(t) * r, Math.random() * (LAST * RISE + 8) - 4, Math.cos(t) * r], i * 3) }
    return a
  }, [count])
  useFrame((_, dt) => { if (!still && mat.current) mat.current.uniforms.uTime!.value += Math.min(dt, 0.05) })
  return (
    <points frustumCulled={false}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[pos, 3]} /></bufferGeometry>
      <shaderMaterial ref={mat} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending}
        vertexShader="uniform float uTime; varying float vA; void main(){ vec3 p = position; p.y += sin(uTime*.2+position.x*3.)*.4; p.x += cos(uTime*.15+position.y)*.3; vec4 m = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*m; gl_PointSize = clamp(26./-m.z, 1., 7.); vA = .25+.35*sin(uTime+position.y*9.); }"
        fragmentShader="varying float vA; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(1.,.82,.58, smoothstep(.5,.0,d)*max(vA,0.)); }" />
    </points>
  )
}

type Pose = [angle: number, distance: number, height: number, lookAcross: number, lookUp: number, shift: number]
const FRONT = Math.PI * 4 // the ladder turns almost twice, so the scenes above it carry on from there
const reach = [1.2, 1, 2.05, 1.75, 1.05] // narrow screens step back to fit each scene in
function pose(stage: number, i: number, wide: boolean): Pose {
  const far = wide ? 1 : reach[stage]!
  if (stage === 0) return [0, 11 * far, AT[0] + 0.6, 0, AT[0], 0.2]
  if (stage === 2) return [FRONT, (wide ? 15.5 : 11) * far, AT[2] + 1.5, 0, AT[2] + 0.75, 0.2]
  if (stage === 3) return [FRONT, (wide ? 13 : 10.5) * far, AT[3] + (wide ? 9 : 7.4 * far), 0, AT[3] + 0.4, 0.2]
  if (stage === 4) return [FRONT, 9.5 * far, AT[4] + 0.2, 0, AT[4], 0.2]
  const end = THREE.MathUtils.smoothstep(i, LAST - 1, LAST)
  return [angle(i) + 0.16, RADIUS + 5.7 + end * 0.5, i * RISE + 0.35, RADIUS * 0.55, i * RISE + 0.35 * (1 - end), 0.2]
}
const near: Pose = [FRONT, 19.5, FIGURE + 0.4, 0, FIGURE, 0.315], hero: Pose = [FRONT, 18, FIGURE + 0.4, 0, FIGURE - 0.4, 0]
function Rig({ still }: { still: boolean }) {
  const { camera, size, invalidate, gl } = useThree(), px = useRef(0), py = useRef(0), lamp = useRef<THREE.DirectionalLight>(null)
  useEffect(() => { view.wake = () => invalidate(); invalidate(); return () => { view.wake = () => {} } }, [invalidate])
  useEffect(() => {
    const at = (e: PointerEvent) => { if (e.buttons && e.type === 'pointermove' && e.target === gl.domElement && now.figure > 0.5) view.spin += e.movementX * 0.008; view.px = e.clientX / innerWidth - 0.5; view.py = e.clientY / innerHeight - 0.5 }
    const down = (e: PointerEvent) => { at(e); if (e.target === gl.domElement && (now.stage < 0.6 || now.figure > 0.5)) requestAnimationFrame(() => requestAnimationFrame(() => send('burst'))) }
    addEventListener('pointermove', at); addEventListener('pointerdown', down)
    return () => { removeEventListener('pointermove', at); removeEventListener('pointerdown', down) }
  }, [gl])
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), k = still ? 1 : 1 - Math.exp(-dt * 3.4), c = camera as THREE.PerspectiveCamera, wide = size.width > 860
    now.stage += (view.stage - now.stage) * k; now.rung += (view.rung - now.rung) * k
    if (Math.abs(view.stage - now.stage) < 0.0005) now.stage = view.stage
    if (!still) { px.current += (view.px - px.current) * k; py.current += (view.py - py.current) * k }
    now.figure += (view.figure - now.figure) * (still ? 1 : 1 - Math.exp(-dt * 2.6)); if (Math.abs(view.figure - now.figure) < 0.002) now.figure = view.figure
    const s = Math.min(Math.floor(now.stage), 3), f = THREE.MathUtils.smootherstep(now.stage - s, 0, 1), from = pose(s, now.rung, wide), to = pose(s + 1, now.rung, wide)
    const [a0, d, h, across, up, shift] = from.map((v, n) => v + (to[n]! - v) * f).map((v, n) => v + ((wide ? near : hero)[n]! - v) * THREE.MathUtils.smootherstep(now.figure, 0, 1)) as Pose, a = a0 + px.current * 0.34
    c.position.set(Math.sin(a) * d, h - py.current * 1.1, Math.cos(a) * d)
    c.lookAt(Math.sin(a0) * across, up, Math.cos(a0) * across)
    c.fov = wide ? 38 : 50; c.setViewOffset(size.width, size.height, wide ? -size.width * shift : 0, wide ? 0 : size.height * 0.17, size.width, size.height)
    lamp.current?.position.set(Math.sin(a - 0.5) * d, 5, Math.cos(a - 0.5) * d)
  }, -1)
  return <directionalLight ref={lamp} intensity={1.4} color="#ffe6c6" />
}

/** The page the storm turns into. */
function Finished({ still }: { still: boolean }) {
  const mesh = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>(null), map = useMemo(() => drawSheet(LAST), [])
  useEffect(() => () => map.dispose(), [map])
  useFrame(() => { const m = mesh.current; if (!m) return; const o = THREE.MathUtils.smoothstep(now.stage, still ? 3.5 : 3.86, 3.995); m.visible = o > 0.01; m.material.opacity = o })
  return <mesh ref={mesh} position={[0, AT[4], 0.08]} onClick={e => { if (now.stage > 3.8) { e.stopPropagation(); location.hash = '#paper' } }}>
    <planeGeometry args={[PAGE[0], PAGE[1]]} /><meshBasicMaterial map={map} transparent toneMapped={false} /></mesh>
}

interface Props { progress: Progress; placed: boolean; focus?: string; active: boolean; home: boolean; onPick?: (id: string) => void }
function Scene({ progress, focus, active, home, onPick }: Props) {
  const [touched, setTouched] = useState<string | null>(null)
  useEffect(() => { const f = (e: Event) => setTouched((e as CustomEvent).detail); bus.addEventListener('touch', f); return () => bus.removeEventListener('touch', f) }, [])
  const under = useMemo(() => (home && touched ? ladder.below(touched).add(touched) : undefined), [home, touched])
  const still = useStill(), next = climb(ladder, progress)[0], anyMarks = Object.keys(progress).length > 0
  const small = matchMedia('(max-width: 860px)').matches
  const lookOf = (id: string): Look => {
    if (under) return under.has(id) ? 'next' : 'missing'
    if (id === next && anyMarks) return 'next'
    if (id === 'paper') return 'plain'
    return !progress[id] ? 'plain' : isKnown(progress, id) ? 'known' : 'missing'
  }
  return (
    <Canvas flat dpr={[1, small ? 1.5 : 1.75]} frameloop={!active ? 'never' : still ? 'demand' : 'always'} camera={{ near: 0.1, far: 80 }} gl={{ antialias: false, powerPreference: 'high-performance' }}>
      <Sky />
      <hemisphereLight args={['#e9f3f0', '#c79a76', 2.25]} />
      <Rig still={still} />
      <Swarm count={small ? 5200 : 13000} />
      {home && <><Sentence /><Landscape /><Finished still={still} /></>}
      <Threads progress={progress} focus={under ? touched! : focus} under={under} />
      {rungs.map((id, i) => home && i === LAST ? null : <Sheet key={id} i={i} look={lookOf(id)} still={still} onPick={onPick} />)}
      <Dust count={small ? 160 : 420} />
      <EffectComposer multisampling={small ? 0 : 4}><Bloom luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.55} mipmapBlur /></EffectComposer>
    </Canvas>
  )
}
class Safe extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? null : this.props.children }
}
function hasWebGL() { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } }
export default function World(p: Props) {
  const [ready, setReady] = useState(false)
  useEffect(() => { Promise.all([document.fonts.load('700 58px "Bricolage Grotesque Variable"'), document.fonts.load('400 30px "Atkinson Hyperlegible Next Variable"')]).finally(() => setReady(true)) }, [])
  const [able] = useState(hasWebGL)
  const [covered, setCovered] = useState(false) // on phones the text slides over the picture, so stop drawing it
  useEffect(() => { const f = () => setCovered(!p.active && innerWidth <= 860 && scrollY > innerHeight * 0.75); f(); addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); return () => { removeEventListener('scroll', f); removeEventListener('resize', f) } }, [p.active])
  return <div className={`world${covered ? ' off' : ''}`} aria-hidden="true">{ready && able && <Safe><Scene {...p} active={!covered} /></Safe>}</div>
}
