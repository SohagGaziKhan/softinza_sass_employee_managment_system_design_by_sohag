import { useEffect, useRef, useState } from 'react'

// Optional Three.js hero backdrop. Lazy-loaded, paused when off-screen or hidden, light on phones,
// skipped for reduced-motion users and falls back to a CSS gradient if WebGL/three is unavailable.
export default function Hero3D() {
  const mount = useRef(null)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    const el = mount.current
    if (!el) return undefined
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setFallback(true); return undefined }
    let stop = () => {}
    let cancelled = false
    ;(async () => {
      try {
        const THREE = await import('three')
        if (cancelled) return
        const small = window.innerWidth < 640
        const renderer = new THREE.WebGLRenderer({ antialias: !small, alpha: true, powerPreference: 'low-power' })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1 : 1.5))
        el.appendChild(renderer.domElement)
        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
        camera.position.z = 7
        const brand = getComputedStyle(document.documentElement).getPropertyValue('--brand-400').trim().split(' ').map(Number)
        const color = new THREE.Color(`rgb(${brand[0] || 251},${brand[1] || 146},${brand[2] || 60})`)
        scene.add(new THREE.AmbientLight(0xffffff, 0.7))
        const dir = new THREE.DirectionalLight(0xffffff, 1.2)
        dir.position.set(3, 4, 5)
        scene.add(dir)
        const group = new THREE.Group()
        const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.2 })
        const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.1, 0.38, small ? 80 : 160, small ? 12 : 24), mat)
        group.add(knot)
        const rings = small ? 0 : 2
        for (let i = 0; i < rings; i++) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1 + i * 0.5, 0.02, 8, 90), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45 }))
          ring.rotation.x = 1.1 + i * 0.5
          group.add(ring)
        }
        group.position.x = small ? 0 : 2.4
        scene.add(group)

        const resize = () => {
          const w = el.clientWidth || 1; const h = el.clientHeight || 1
          renderer.setSize(w, h)
          camera.aspect = w / h
          camera.updateProjectionMatrix()
        }
        resize()
        const ro = new ResizeObserver(resize)
        ro.observe(el)
        let px = 0; let py = 0
        const onMove = (e) => { px = (e.clientX / window.innerWidth - 0.5) * 0.6; py = (e.clientY / window.innerHeight - 0.5) * 0.6 }
        if (!small) window.addEventListener('pointermove', onMove)
        let visible = true; let raf = 0
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
        io.observe(el)
        const tick = () => {
          raf = requestAnimationFrame(tick)
          if (!visible || document.hidden) return
          knot.rotation.x += 0.004; knot.rotation.y += 0.006
          group.rotation.y += (px - group.rotation.y) * 0.05
          group.rotation.x += (py - group.rotation.x) * 0.05
          renderer.render(scene, camera)
        }
        tick()
        stop = () => {
          cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); window.removeEventListener('pointermove', onMove)
          knot.geometry.dispose(); mat.dispose(); renderer.dispose(); renderer.domElement.remove()
        }
      } catch {
        if (!cancelled) setFallback(true)
      }
    })()
    return () => { cancelled = true; stop() }
  }, [])

  return (
    <div className="absolute inset-0 -z-10 bg-gradient-to-br from-ink-900 via-ink-800 to-brand-900" aria-hidden>
      {fallback && <div className="absolute -right-24 top-1/4 h-80 w-80 rounded-full bg-brand-500/30 blur-3xl" />}
      <div ref={mount} className="absolute inset-0" />
    </div>
  )
}
