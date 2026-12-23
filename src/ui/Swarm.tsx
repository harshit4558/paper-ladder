import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { asks, attend, words } from '../data/sentence'
import { descend, EDGE, hill, isFlat, lowest } from '../engine/hill'
import { bus, now, send, useStill, view } from '../store'
import { figure } from './figures'
import { AT, FIGURE, LAST, PAGE, RADIUS, RISE, TURN } from './places'

const vertex = `
  attribute vec4 aSeed; attribute vec2 aCell; attribute vec4 aFrom; attribute vec4 aTo; uniform float uFigure, uMorph, uTurn;
  uniform float uStage, uTime, uSrc, uSize; uniform float uW[7]; uniform vec3 uMouse; uniform float uClear; uniform vec4 uBurst;
  varying vec3 vTint; varying float vLight; varying float vGlow;
  const float PI = 3.14159265;
  float hill(vec2 p){ return 1.3 + 0.045*dot(p,p) + 0.35*sin(p.x*1.1)*cos(p.y*0.9)
    - 1.5*exp(-(pow(p.x-2.2,2.)+pow(p.y+1.2,2.))/1.8) - 0.9*exp(-(pow(p.x+2.4,2.)+pow(p.y-1.6,2.))/1.5); }
  // Each shape gives a place, a facing direction (w: how firmly it is held) and a size.
  void shape(int k, out vec3 p, out vec4 n, out float size, out float glow){
    n = vec4(0.,0.,1.,0.); size = 1.; glow = 0.;
    if (k == 0) { // a tornado of loose pages
      float h = pow(aSeed.y, 0.8), loose = step(0.86, aSeed.w);
      float r = 0.35 + 3.9*pow(h,1.5) + (aSeed.x-0.5)*(0.5+h) + loose*(1.5+aSeed.z*5.);
      float a = aSeed.x*2.*PI*7. + uTime*(1.5/(0.55+r*0.42)) + h*5.;
      vec2 lean = vec2(sin(uTime*0.4+h*2.6), cos(uTime*0.33+h*2.1))*0.55*h;
      p = vec3(sin(a)*r+lean.x, ${AT[0].toFixed(1)} - 3.7 + h*7.6 + (aSeed.z-0.5)*0.5, cos(a)*r+lean.y);
      size = 0.8 + aSeed.z*1.5; glow = (1.-smoothstep(0.,0.35,h))*0.5;
    } else if (k == 1) { // two rails beside the sheets
      float u = aSeed.x*${LAST}.0, side = aSeed.y < 0.5 ? -1. : 1., stray = step(0.8, aSeed.w);
      float a = u*${TURN} + side*0.5, r = ${RADIUS} - 0.3 + (aSeed.z-0.5)*0.16 + stray*(aSeed.y*5.-1.);
      float drift = fract(aSeed.z + uTime*0.012)*1.4 - 0.7;
      p = vec3(sin(a+stray*aSeed.z*6.)*r, u*${RISE} + drift*(0.3+stray*2.), cos(a+stray*aSeed.z*6.)*r); size = 0.62 + stray*0.5; glow = 0.12;
    } else if (k == 2) { // streams from the asking word to every word
      float id = floor(aSeed.x*7.), t = fract(aSeed.y + uTime*0.09*(0.7+aSeed.z*0.6)), w = uW[int(id)];
      float x = (id-3.)*1.45, dx = x-uSrc, thick = 0.05 + 0.5*w;
      float ang = aSeed.z*2.*PI, rad = sqrt(aSeed.w)*thick*(0.35+sin(t*PI));
      if (abs(dx) < 0.1) p = vec3(uSrc + sin(t*2.*PI)*0.55, 0.95 - cos(t*2.*PI)*0.75, 0.);
      else p = vec3(mix(uSrc, x, t), 0.35 + sin(t*PI)*(0.7+abs(dx)*0.42), sin(t*PI)*0.7);
      p += vec3(cos(ang)*rad*0.6, sin(ang)*rad, cos(ang)*rad); p.y += ${AT[2].toFixed(1)};
      size = 0.85*step(fract(aSeed.w*7.31+aSeed.z), 0.05 + w*1.25); glow = 0.15 + w;
    } else if (k == 3) { // the landscape
      vec2 g = (aCell-0.5)*${(EDGE * 2).toFixed(1)}; float y = hill(g), e = 0.05;
      p = vec3(g.x, ${AT[3].toFixed(1)} + y, g.y);
      n = vec4(normalize(vec3(hill(g-vec2(e,0.))-hill(g+vec2(e,0.)), 2.*e, hill(g-vec2(0.,e))-hill(g+vec2(0.,e)))), 1.);
      size = 1.05; glow = 1.-smoothstep(0.15, 1.5, y);
    } else { // the finished page
      p = vec3((aCell.x-0.5)*${PAGE[0].toFixed(2)}, ${AT[4].toFixed(1)} + (aCell.y-0.5)*${PAGE[1].toFixed(2)}, -0.03); n = vec4(0.,0.,1.,1.); size = 0.8;
    }
  }
  void main(){
    float s = clamp(uStage, 0., 3.999), f = fract(s); int k = int(floor(s));
    float e = smoothstep(aSeed.z*0.45, aSeed.z*0.45+0.55, f);
    vec3 pa, pb; vec4 na, nb; float sa, sb, ga, gb;
    shape(k, pa, na, sa, ga); shape(k+1, pb, nb, sb, gb);
    vec3 p = mix(pa, pb, e); float fly = sin(e*PI), hold = mix(na.w, nb.w, e);
    float whirl = aSeed.x*2.*PI + e*5.; // pages spread out while they travel
    p.xz += vec2(sin(whirl), cos(whirl))*fly*(1.2+aSeed.w*3.2);
    float size = mix(sa, sb, e) + fly*0.5;

    // On reading pages the sheets leave the scene and build a figure instead.
    float g = smoothstep(aSeed.z*0.45, aSeed.z*0.45+0.55, uFigure), m = smoothstep(aSeed.y*0.5, aSeed.y*0.5+0.5, uMorph), soar = sin(m*PI);
    if (uFigure > 0.) {
      vec4 fig = mix(aFrom, aTo, m); float swirl = aSeed.x*2.*PI + m*6., lost = step(0.95, aSeed.w), c = cos(uTurn), d = sin(uTurn);
      vec3 fp = fig.xyz + vec3(sin(swirl), cos(swirl*1.3)*0.7, cos(swirl))*soar*(0.6+aSeed.w*2.2);
      fp = mix(fp, vec3(sin(aSeed.x*44.+uTime*0.1)*4.2, cos(aSeed.y*37.+uTime*0.13)*4., sin(aSeed.z*50.)*3.), lost); // a few drift free
      fp += 0.035*vec3(sin(uTime*1.1+aSeed.x*30.), cos(uTime*0.9+aSeed.y*30.), sin(uTime+aSeed.z*30.));
      fp = vec3(c*fp.x + d*fp.z, fp.y, c*fp.z - d*fp.x);
      p = mix(p, fp + vec3(0., ${FIGURE.toFixed(1)}, 0.), g) + vec3(sin(whirl), 0., cos(whirl))*sin(g*PI)*3.;
      size = mix(size, 0.66 + soar*0.4, g); hold = mix(hold, 0.72*(1.-soar)*(1.-lost), g); ga = mix(ga, fig.w*(1.-lost), g); gb = mix(gb, fig.w*(1.-lost), g);
      na.xyz = mix(na.xyz, vec3(d, 0.15, c), g); nb.xyz = mix(nb.xyz, vec3(d, 0.15, c), g);
    }
    vec4 seen = projectionMatrix*viewMatrix*vec4(p, 1.); float dist = distance(cameraPosition, p); // keep the words readable
    size *= mix(1., smoothstep(-0.30, 0.0, seen.x/seen.w), uClear);
    size *= smoothstep(2., 4.5, dist)*mix(1., smoothstep(5.2, 6.2, dist), smoothstep(0.5, 0.95, 1.-abs(s-1.))*(1.-g));
    vec3 away = p-uMouse; float near = exp(-dot(away,away)*mix(0.75, 1.6, hold))*(1.-smoothstep(3.3, 3.8, s));
    p += normalize(away+0.0001)*near*mix(1.0, 0.0, step(2.5,s)*step(s,3.5));
    p.y += near*0.35*step(2.5,s)*step(s,3.5);
    vec3 blast = p-uBurst.xyz; float ring = length(blast)-uBurst.w*7.;
    p += normalize(blast+0.0001)*exp(-ring*ring*0.6)*2.6*exp(-uBurst.w*1.5)*step(uBurst.w,3.);

    float spin = uTime*(0.5+aSeed.w*1.4) + aSeed.x*40.;
    vec3 wild = normalize(vec3(sin(spin), cos(spin*0.7+aSeed.y*9.), sin(spin*0.5+aSeed.z*9.)+0.3));
    vec3 n = normalize(mix(wild, mix(na.xyz, nb.xyz, e), clamp(hold-near*0.7*(1.-smoothstep(2.4, 2.9, s)), 0., 1.)) + 0.0001);
    vec3 t = normalize(cross(abs(n.y) > 0.95 ? vec3(0.,0.,1.) : vec3(0.,1.,0.), n)), b = cross(n, t);
    vec3 q = position*uSize*size; q.z += q.x*q.x*3.*(1.-hold);
    vec4 world = vec4(p + t*q.x + b*q.y + n*q.z, 1.);
    gl_Position = projectionMatrix*viewMatrix*world;

    vec3 eye = normalize(cameraPosition-world.xyz); vec3 lamp = normalize(eye + vec3(-0.5,0.8,0.));
    vLight = 0.42 + 0.62*abs(dot(n, lamp)); vGlow = clamp(mix(ga, gb, e) + near*0.8, 0., 1.4);
    vec3 paper = mix(vec3(0.93,0.84,0.69), vec3(0.99,0.95,0.87), aSeed.w);
    vec3 cool = vec3(0.36,0.55,0.62);
    vTint = mix(paper, cool, smoothstep(2.4,3.,s)*(1.-smoothstep(3.1,3.6,s))*0.55);
  }`
const fragment = `
  varying vec3 vTint; varying float vLight; varying float vGlow;
  void main(){ vec3 c = vTint*vLight; c = mix(c, vec3(1.35,0.50,0.20), clamp(vGlow,0.,1.)*0.8); gl_FragColor = vec4(c, 1.); }`

const plane = new THREE.Plane(), ray = new THREE.Raycaster(), hit = new THREE.Vector3(), ndc = new THREE.Vector2(), dir = new THREE.Vector3(), mid = new THREE.Vector3()
export function Swarm({ count }: { count: number }) {
  const still = useStill(), mesh = useRef<THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>>(null), w = useRef([0, 0, 0, 0, 0, 0, 0])
  const { geometry, material } = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1.3, 2, 1)
    g.index = quad.index; g.setAttribute('position', quad.getAttribute('position')); g.instanceCount = count
    const seed = new Float32Array(count * 4).map(() => Math.random()), cell = new Float32Array(count * 2)
    const cols = Math.floor(Math.sqrt(count)), rows = Math.ceil(count / cols)
    for (let i = 0; i < count; i++) cell.set([((i % cols) + 0.5) / cols, (Math.floor(i / cols) + 0.5) / rows], i * 2)
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4)); g.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 2))
    for (const k of ['aFrom', 'aTo']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4))
    const m = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, side: THREE.DoubleSide, uniforms: {
      uStage: { value: 0 }, uTime: { value: 20 }, uSrc: { value: 2.9 }, uSize: { value: 0.092 * Math.sqrt(13000 / count) ** 0.6 }, uW: { value: w.current },
      uClear: { value: 0 }, uFigure: { value: 0 }, uMorph: { value: 1 }, uTurn: { value: 0 }, uMouse: { value: new THREE.Vector3(0, -99, 0) }, uBurst: { value: new THREE.Vector4(0, -99, 0, 9) } } })
    return { geometry: g, material: m }
  }, [count])
  useEffect(() => () => { geometry.dispose(); material.dispose() }, [geometry, material])
  useEffect(() => {
    const burst = () => { if (!still) material.uniforms.uBurst!.value.set(...material.uniforms.uMouse!.value.toArray(), 0) }
    bus.addEventListener('burst', burst); return () => bus.removeEventListener('burst', burst)
  }, [material, still])
  useEffect(() => {
    let shown = ''
    const change = () => {
      if (!view.shape || view.shape === shown) return
      shown = view.shape
      const from = geometry.getAttribute('aFrom') as THREE.InstancedBufferAttribute, to = geometry.getAttribute('aTo') as THREE.InstancedBufferAttribute, u = material.uniforms, m = now.figure < 0.02 ? 1 : u.uMorph!.value as number
      const a = from.array as Float32Array, b = to.array as Float32Array, seed = geometry.getAttribute('aSeed').array
      for (let i = 0; i < a.length; i++) { const w = THREE.MathUtils.smoothstep(m, seed[i - (i % 4) + 1]! * 0.5, seed[i - (i % 4) + 1]! * 0.5 + 0.5); a[i] = a[i]! + (b[i]! - a[i]!) * w } // carry on from wherever each sheet is
      b.set(figure(shown, count)); if (now.figure < 0.02) a.set(b)
      from.needsUpdate = to.needsUpdate = true; u.uMorph!.value = still ? 1 : 0; view.wake()
    }
    change(); bus.addEventListener('figure', change); return () => bus.removeEventListener('figure', change)
  }, [geometry, material, count, still])
  useFrame(({ camera, size }, raw) => {
    const dt = Math.min(raw, 0.05), k = still ? 1 : 1 - Math.exp(-dt * 4), u = material.uniforms
    u.uStage!.value = now.stage; if (!still) u.uTime!.value += dt
    u.uFigure!.value = now.figure; u.uMorph!.value = Math.min(1, u.uMorph!.value + dt / 1.5); view.spin *= Math.exp(-dt * 0.5)
    u.uTurn!.value = Math.sin(view.turn) * 0.55 + view.spin + (still ? 0 : Math.sin(u.uTime!.value * 0.35) * 0.18)
    u.uBurst!.value.w += dt; u.uClear!.value = size.width > 860 ? 1 : 0
    const goal = attend(view.word); goal.forEach((v, i) => { w.current[i]! += (v - w.current[i]!) * k }); u.uW!.value = w.current
    u.uSrc!.value += ((view.word - 3) * 1.45 - u.uSrc!.value) * k
    // Put the pointer on a plane through whatever the camera is looking at.
    const land = now.stage > 2.5 && now.stage < 3.5
    camera.getWorldDirection(dir); mid.copy(camera.position).addScaledVector(dir, now.figure > 0.5 ? 19 : now.stage > 0.5 && now.stage < 1.5 ? 6.4 : 10)
    if (land && now.figure < 0.5) plane.set(dir.set(0, 1, 0), -(AT[3] + 1)); else plane.setFromNormalAndCoplanarPoint(dir, mid)
    ray.setFromCamera(ndc.set(view.px * 2, -view.py * 2), camera)
    if (ray.ray.intersectPlane(plane, hit) && !still) u.uMouse!.value.lerp(hit, u.uMouse!.value.y < -90 ? 1 : 1 - Math.exp(-dt * 12))
  })
  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} raycast={() => null} />
}

function wordTexture(text: string) {
  const el = document.createElement('canvas'); el.width = 384; el.height = 160
  const g = el.getContext('2d')!; g.fillStyle = '#fbf4e6'; g.fillRect(0, 0, 384, 160)
  g.fillStyle = '#14262a'; g.font = '700 84px "Bricolage Grotesque Variable"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 192, 84)
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
export function Sentence() {
  const root = useRef<THREE.Group>(null), maps = useMemo(() => words.map(wordTexture), [])
  useEffect(() => () => maps.forEach(m => m.dispose()), [maps])
  useFrame(({ clock }) => {
    const g = root.current; if (!g) return
    const show = THREE.MathUtils.smoothstep(1 - Math.abs(now.stage - 2), 0.45, 0.95); g.visible = show > 0.01
    g.children.forEach((c, i) => { const on = i === view.word; c.scale.setScalar(show * (on ? 1.16 : 1)); c.position.y = AT[2] - 0.2 + Math.sin(clock.elapsedTime * 0.8 + i) * 0.04 })
  })
  return <group ref={root}>{words.map((x, i) => (
    <mesh key={i} position={[(i - 3) * 1.45, AT[2] - 0.2, 0.1]} onClick={asks[i] && (e => { if (now.stage > 1.6 && now.stage < 2.4) { e.stopPropagation(); send('word', i) } })}
      onPointerOver={asks[i] && (() => { if (Math.abs(now.stage - 2) < 0.4) document.body.style.cursor = 'pointer' })} onPointerOut={() => { document.body.style.cursor = '' }}>
      <planeGeometry args={[1.32, 0.55]} /><meshBasicMaterial map={maps[i]} color={asks[i] ? '#ffffff' : '#a99fa6'} toneMapped={false} />
    </mesh>))}</group>
}

const TRAIL = 260
interface Ball { x: number; z: number; n: number; done: boolean; line: THREE.Line; mesh: THREE.Mesh }
export function Landscape() {
  const root = useRef<THREE.Group>(null), balls = useRef<Ball[]>([]), still = useStill()
  const kit = useMemo(() => ({ ball: new THREE.SphereGeometry(0.16, 24, 16), skin: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.35, 0.9), toneMapped: false }), thread: new THREE.LineBasicMaterial({ color: '#ffe3b0' }) }), [])
  const drop = useMemo(() => (x: number, z: number) => {
    const g = root.current; if (!g) return
    if (balls.current.length >= 6) { const old = balls.current.shift()!; g.remove(old.line, old.mesh); old.line.geometry.dispose() }
    const line = new THREE.Line(new THREE.BufferGeometry(), kit.thread), mesh = new THREE.Mesh(kit.ball, kit.skin), b: Ball = { x, z, n: 0, done: false, line, mesh }
    line.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3)); line.frustumCulled = false; line.raycast = () => {}; mesh.raycast = () => {}
    g.add(line, mesh); balls.current.push(b); send('dropped'); view.wake()
  }, [kit])
  useEffect(() => {
    const go = () => { const r = () => (Math.random() * 2 - 1) * EDGE * 0.85; drop(r(), r()) }
    bus.addEventListener('drop', go)
    return () => { bus.removeEventListener('drop', go); kit.ball.dispose(); kit.skin.dispose(); kit.thread.dispose() }
  }, [drop, kit])
  useFrame(() => {
    const g = root.current; if (!g) return
    g.visible = now.stage > 2.75 && now.stage < 3.3
    for (const b of balls.current) {
      if (b.done) continue
      const p = b.line.geometry.getAttribute('position') as THREE.BufferAttribute
      for (let s = still ? TRAIL : 1; s > 0 && !b.done; s--) {
        for (let j = 0; j < 3; j++) [b.x, b.z] = descend(b.x, b.z, 0.012)
        const y = AT[3] + hill(b.x, b.z) + 0.16
        p.setXYZ(b.n++, b.x, y, b.z); b.mesh.position.set(b.x, y, b.z)
        if (isFlat(b.x, b.z) || b.n >= TRAIL) { b.done = true; send('landed', { loss: hill(b.x, b.z), best: hill(b.x, b.z) - lowest < 0.05 }) }
      }
      b.line.geometry.setDrawRange(0, b.n); p.needsUpdate = true
    }
  })
  const click = (e: ThreeEvent<MouseEvent>) => { if (e.delta < 8 && Math.abs(now.stage - 3) < 0.25) { const c = (v: number) => THREE.MathUtils.clamp(v, -EDGE, EDGE); drop(c(e.point.x), c(e.point.z)) } }
  return <><group ref={root} /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, AT[3] + 1, 0]} onClick={click}><planeGeometry args={[EDGE * 2.2, EDGE * 2.2]} /><meshBasicMaterial colorWrite={false} depthWrite={false} /></mesh></>
}
