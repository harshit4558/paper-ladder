import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import * as THREE from 'three'
import { ladder } from '../data/concepts'
import { rungOf, rungs } from '../data/rungs'
import { climb, isKnown, type Progress } from '../engine/progress'
import { useStill, view } from '../store'

const LAST = rungs.length - 1
const RISE = 1.75, TURN = 0.7, RADIUS = 2.6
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
function drawSheet(i: number) {
  const c = ladder.get(rungs[i]!), top = i === LAST, el = document.createElement('canvas')
  el.width = 512; el.height = 680
  const g = el.getContext('2d')!
  g.fillStyle = '#fbf4e6'; g.fillRect(0, 0, 512, 680)
  for (let n = 0; n < 1400; n++) { g.fillStyle = `rgba(90,60,30,${Math.random() * 0.045})`; g.fillRect(Math.random() * 512, Math.random() * 680, 1 + Math.random() * 7, 1) }
  g.fillStyle = '#14262a'
  g.font = '700 58px "Bricolage Grotesque Variable"'
  let y = wrap(g, c.title, 44, 104, 430, 60)
  g.font = `400 ${top ? 32 : 44}px "Atkinson Hyperlegible Next Variable"`
  y = wrap(g, c.formula, 44, y + (top ? 14 : 34), 430, 52)
  if (top) { // the shape of a real first page
    g.fillStyle = 'rgba(20,38,42,.2)'
    for (let r = 0; r < 14; r++) for (const x of [44, 268]) g.fillRect(x, y + 24 + r * 20, r === 13 ? 120 : 200, 7)
  } else {
    g.fillStyle = '#c8461c'; g.fillRect(44, 500, 56, 6)
    g.fillStyle = '#34484c'; g.font = '400 31px "Atkinson Hyperlegible Next Variable"'
    wrap(g, c.line, 44, 552, 430, 39)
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
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), k = still ? 1 : 1 - Math.exp(-dt * 5)
    if (!still) uniforms.uTime.value += dt
    hover.current += ((over ? 1 : 0) - hover.current) * k
    uniforms.uDim.value += ((look === 'missing' ? 1 - hover.current * 0.6 : 0) - uniforms.uDim.value) * k
    uniforms.uWarm.value += ((look === 'next' ? 1 : 0) - uniforms.uWarm.value) * k
    uniforms.uCurl.value = 0.16 - hover.current * 0.13
    if (group.current && !still) {
      group.current.position.y = p.y + Math.sin(uniforms.uTime.value * 0.6) * 0.05
      group.current.rotation.z = Math.sin(uniforms.uTime.value * 0.43) * 0.03 + (i % 2 ? 0.05 : -0.05)
    }
  })
  return (
    <group ref={group} position={p} rotation={[0, angle(i), i % 2 ? 0.05 : -0.05]} scale={top ? 1.35 : 1}>
      <mesh geometry={geometry} material={material}
        onPointerOver={onPick && (e => { e.stopPropagation(); setOver(true) })} onPointerOut={onPick && (() => setOver(false))}
        onClick={onPick && (e => { e.stopPropagation(); onPick(rungs[i]!) })} />
    </group>
  )
}

function Threads({ progress, focus }: { progress: Progress; focus?: string }) {
  const threads = useMemo(() => ladder.concepts.flatMap(c => c.needs.map(n => {
    const a = spot(rungOf(n.id)), b = spot(rungOf(c.id)), mid = a.clone().add(b).multiplyScalar(0.5)
    mid.x *= 0.25; mid.z *= 0.25
    return { from: n.id, to: c.id, points: new THREE.QuadraticBezierCurve3(a, mid, b).getPoints(28) }
  })), [])
  return <>{threads.map(t => {
    const lit = t.to === focus || t.from === focus, known = isKnown(progress, t.from)
    return <Line key={t.from + t.to} points={t.points} lineWidth={lit ? 2.6 : 1.1} transparent opacity={lit ? 1 : known ? 0.6 : 0.24} color={lit ? '#ff7a48' : known ? '#ffd9a0' : '#9fc4c4'} />
  })}</>
}

function Sky() {
  const mat = useRef<THREE.ShaderMaterial>(null), { camera, size } = useThree()
  const uniforms = useMemo(() => ({ uUp: { value: 0 }, uRatio: { value: 1 }, uTime: { value: 0 } }), [])
  const still = useStill()
  useFrame((_, dt) => {
    const u = mat.current?.uniforms; if (!u) return // the renderer keeps its own copy, so write to that one
    u.uUp!.value = THREE.MathUtils.clamp(camera.position.y / (LAST * RISE), 0, 1); u.uRatio!.value = size.width / size.height; if (!still) u.uTime!.value += Math.min(dt, 0.05)
  })
  return (
    <mesh frustumCulled={false} renderOrder={-10}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial ref={mat} uniforms={uniforms} depthWrite={false} depthTest={false}
        vertexShader="varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }"
        fragmentShader={`
          varying vec2 vUv; uniform float uUp; uniform float uRatio; uniform float uTime;
          float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
            return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
          float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i=0;i<4;i++){ v += a*noise(p); p = p*2.03+7.1; a *= 0.5; } return v; }
          void main(){
            float dawn = smoothstep(0.80, 0.98, uUp);
            vec3 low = mix(vec3(0.020,0.058,0.068), vec3(0.052,0.190,0.215), smoothstep(0.0, 0.65, uUp));
            vec3 high = mix(vec3(0.008,0.026,0.036), vec3(0.022,0.096,0.125), smoothstep(0.0, 0.65, uUp));
            vec3 night = mix(low, high, vUv.y);
            vec3 day = mix(vec3(0.965,0.560,0.330), vec3(0.985,0.905,0.780), smoothstep(-0.15, 0.62, vUv.y));
            vec3 c = mix(night, day, dawn);
            vec2 p = vec2(vUv.x * uRatio, vUv.y);
            float mist = fbm(p * vec2(1.3, 2.6) + vec2(uTime * 0.012, uUp * 5.0));
            c += (mist - 0.45) * mix(vec3(0.030,0.085,0.090), vec3(0.10,0.07,0.05), dawn);
            float sun = exp(-3.2 * distance(p, vec2(uRatio * 0.72, 0.12 + 0.35 * dawn)));
            c += vec3(1.0,0.52,0.26) * sun * smoothstep(0.35, 0.9, uUp) * 0.34;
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

function Rig({ still, side }: { still: boolean; side: boolean }) {
  const { camera, size, invalidate } = useThree(), at = useRef(view.rung), px = useRef(0), py = useRef(0)
  const lamp = useRef<THREE.DirectionalLight>(null)
  useEffect(() => { view.wake = () => invalidate(); return () => { view.wake = () => {} } }, [invalidate])
  useEffect(() => {
    const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') { view.px = e.clientX / innerWidth - 0.5; view.py = e.clientY / innerHeight - 0.5 } }
    addEventListener('pointermove', move); return () => removeEventListener('pointermove', move)
  }, [])
  useEffect(() => {
    const c = camera as THREE.PerspectiveCamera, wide = size.width > 860
    if (side) c.setViewOffset(size.width, size.height, wide ? -size.width * 0.2 : 0, wide ? 0 : size.height * 0.17, size.width, size.height); else c.clearViewOffset()
    c.fov = wide ? 38 : 50; c.updateProjectionMatrix(); invalidate()
  }, [camera, size, side, invalidate])
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), k = still ? 1 : 1 - Math.exp(-dt * 3.2)
    at.current += (view.rung - at.current) * k
    if (!still) { px.current += (view.px - px.current) * k; py.current += (view.py - py.current) * k }
    const i = at.current, end = THREE.MathUtils.smoothstep(i, LAST - 1, LAST)
    const a = angle(i) + px.current * 0.34 + 0.16, d = RADIUS + 5.7 + end * 0.5, y = i * RISE
    camera.position.set(Math.sin(a) * d, y + 0.35 - py.current * 0.9, Math.cos(a) * d)
    camera.lookAt(Math.sin(angle(i)) * RADIUS * 0.55, y + 0.35 * (1 - end), Math.cos(angle(i)) * RADIUS * 0.55)
    lamp.current?.position.set(Math.sin(a - 0.5) * d, 5, Math.cos(a - 0.5) * d)
  })
  return <directionalLight ref={lamp} intensity={1.4} color="#ffe6c6" />
}

interface Props { progress: Progress; placed: boolean; focus?: string; active: boolean; side: boolean; onPick?: (id: string) => void }
function Scene({ progress, focus, active, side, onPick }: Props) {
  const still = useStill(), next = climb(ladder, progress)[0], anyMarks = Object.keys(progress).length > 0
  const small = matchMedia('(max-width: 860px)').matches
  const lookOf = (id: string): Look => {
    if (id === next && anyMarks) return 'next'
    if (id === 'paper') return 'plain'
    return !progress[id] ? 'plain' : isKnown(progress, id) ? 'known' : 'missing'
  }
  return (
    <Canvas flat dpr={[1, small ? 1.5 : 1.75]} frameloop={!active ? 'never' : still ? 'demand' : 'always'} camera={{ near: 0.1, far: 60 }} gl={{ antialias: false, powerPreference: 'high-performance' }}>
      <Sky />
      <hemisphereLight args={['#e9f3f0', '#c79a76', 2.25]} />
      <Rig still={still} side={side} />
      <Threads progress={progress} focus={focus} />
      {rungs.map((id, i) => <Sheet key={id} i={i} look={lookOf(id)} still={still} onPick={onPick} />)}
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
  return <div className={`world${p.active ? '' : ' off'}`} aria-hidden="true">{ready && able && <Safe><Scene {...p} /></Safe>}</div>
}
