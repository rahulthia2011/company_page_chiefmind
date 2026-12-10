import * as THREE from 'three'

export type SoftwareScene = {
  setPaused: (paused: boolean) => void
  dispose: () => void
}

type AnimatedScene = {
  group: THREE.Group
  update: (time: number) => void
}

const ink = 0x191919
const ice = 0xeeeeee
const silver = 0x8d8d8d

function line(points: THREE.Vector3[], color = silver, opacity = 0.4) {
  return new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity }),
  )
}

function softwareScene(): AnimatedScene {
  const group = new THREE.Group()
  const network = new THREE.Group()
  group.add(network)
  const core = new THREE.Group()
  network.add(core)
  const coreGeometry = new THREE.BoxGeometry(1.65, 1.65, 1.65)
  const edgeMaterial = new THREE.LineBasicMaterial({ color: ice, transparent: true, opacity: 0.8 })
  core.add(new THREE.LineSegments(new THREE.EdgesGeometry(coreGeometry), edgeMaterial))
  const coreMaterial = new THREE.MeshStandardMaterial({
    color: silver, metalness: 0.7, roughness: 0.3, flatShading: true,
  })
  const processor = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), coreMaterial)
  core.add(processor)
  const moduleGeometry = new THREE.BoxGeometry(0.6, 0.6, 0.6)
  const moduleEdges = new THREE.EdgesGeometry(moduleGeometry)
  const moduleMaterial = new THREE.MeshStandardMaterial({ color: ink, metalness: 0.4, roughness: 0.5 })
  const pulseGeometry = new THREE.SphereGeometry(0.06, 12, 8)
  const pulseMaterial = new THREE.MeshBasicMaterial({ color: ice })
  const paths: { curve: THREE.CatmullRomCurve3; pulse: THREE.Mesh; offset: number }[] = []
  for (const side of [-1, 1]) {
    for (let index = 0; index < 4; index += 1) {
      const position = new THREE.Vector3(side * 2.6, (index - 1.5) * 0.95, index % 2 ? 0.8 : -0.8)
      const module = new THREE.Group()
      module.position.copy(position)
      module.add(new THREE.Mesh(moduleGeometry, moduleMaterial))
      module.add(new THREE.LineSegments(moduleEdges, edgeMaterial))
      network.add(module)
      const endpoint = new THREE.Vector3(side * 0.85, position.y * 0.3, position.z * 0.3)
      const points = [
        position,
        new THREE.Vector3(side * 1.7, position.y, position.z * 0.8),
        endpoint,
      ]
      const curve = new THREE.CatmullRomCurve3(side < 0 ? points : points.reverse())
      network.add(line(curve.getPoints(48), silver, 0.65))
      const pulse = new THREE.Mesh(pulseGeometry, pulseMaterial)
      network.add(pulse)
      paths.push({ curve, pulse, offset: index / 4 })
    }
  }
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.008, 6, 100),
    new THREE.MeshBasicMaterial({ color: silver, transparent: true, opacity: 0.35 }),
  )
  ring.rotation.x = Math.PI / 2.8
  network.add(ring)
  return {
    group,
    update(time) {
      network.rotation.y = Math.sin(time * 0.18) * 0.18
      core.rotation.set(time * 0.16, time * 0.23, 0.15)
      processor.scale.setScalar(1 + Math.sin(time * 1.8) * 0.08)
      ring.rotation.z = time * 0.1
      paths.forEach(({ curve, pulse, offset }) => {
        curve.getPointAt((time * 0.3 + offset) % 1, pulse.position)
      })
    },
  }
}

export function createSoftwareScene(container: HTMLElement, onError: (message: string) => void): SoftwareScene {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  container.append(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
  camera.position.set(0, 3.4, 10)
  camera.lookAt(0, 0.2, 0)
  scene.add(new THREE.AmbientLight(0xe7e7e7, 2))
  const light = new THREE.DirectionalLight(0xffffff, 3)
  light.position.set(2, 7, 5)
  scene.add(light)
  const visual = new THREE.Group()
  const software = softwareScene()
  visual.add(software.group)
  scene.add(visual)

  let paused = true
  let visible = false
  let disposed = false
  let contextLost = false
  let frame = 0
  let previousTime = 0
  let time = 0
  const pointer = new THREE.Vector2()

  const render = (delta: number) => {
    time += delta
    visual.rotation.y = paused ? 0 : THREE.MathUtils.damp(visual.rotation.y, pointer.x * 0.12, 4, delta)
    visual.rotation.x = paused ? 0 : THREE.MathUtils.damp(visual.rotation.x, pointer.y * 0.06, 4, delta)
    software.update(time)
    renderer.render(scene, camera)
  }

  const tick = (now: number) => {
    frame = 0
    if (disposed || contextLost || paused || !visible || document.hidden) return
    const delta = previousTime ? Math.min((now - previousTime) / 1000, 0.05) : 0
    previousTime = now
    render(delta)
    frame = requestAnimationFrame(tick)
  }

  const schedule = () => {
    cancelAnimationFrame(frame)
    previousTime = 0
    if (!disposed && !contextLost && !paused && visible && !document.hidden) {
      frame = requestAnimationFrame(tick)
    }
  }

  const resize = () => {
    const { width, height } = container.getBoundingClientRect()
    if (!width || !height || contextLost) return
    renderer.setSize(width, height)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    render(0)
  }
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(container)
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    schedule()
  })
  visibilityObserver.observe(container)

  const handlePointer = (event: PointerEvent) => {
    const bounds = container.getBoundingClientRect()
    pointer.set((event.clientX - bounds.left) / bounds.width - 0.5, (event.clientY - bounds.top) / bounds.height - 0.5)
  }
  const resetPointer = () => pointer.set(0, 0)
  const handleContextLost = (event: Event) => {
    event.preventDefault()
    contextLost = true
    cancelAnimationFrame(frame)
    console.error('Chiefmind 3D software preview: WebGL context lost.')
    onError('The 3D preview was interrupted. Refresh the page to try again.')
  }
  container.addEventListener('pointermove', handlePointer)
  container.addEventListener('pointerleave', resetPointer)
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost)
  document.addEventListener('visibilitychange', schedule)
  resize()

  return {
    setPaused(value) {
      paused = value
      if (!contextLost) render(0)
      schedule()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      visibilityObserver.disconnect()
      document.removeEventListener('visibilitychange', schedule)
      container.removeEventListener('pointermove', handlePointer)
      container.removeEventListener('pointerleave', resetPointer)
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost)
      const geometries = new Set<THREE.BufferGeometry>()
      const materials = new Set<THREE.Material>()
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points) {
          geometries.add(object.geometry)
          const entries = Array.isArray(object.material) ? object.material : [object.material]
          entries.forEach((material) => materials.add(material))
        }
      })
      geometries.forEach((geometry) => geometry.dispose())
      materials.forEach((material) => material.dispose())
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}
