import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import type { SoftwareScene } from '@/lib/software-scene'
import './SoftwareSection.css'

export default function SoftwareSection() {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const hostRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<SoftwareScene | null>(null)

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches)
    preference.addEventListener('change', handleChange)
    return () => preference.removeEventListener('change', handleChange)
  }, [])

  useEffect(() => {
    let cancelled = false
    let instance: SoftwareScene | undefined
    const initialize = async () => {
      try {
        const { createSoftwareScene } = await import('@/lib/software-scene')
        if (cancelled || !hostRef.current) return
        instance = createSoftwareScene(hostRef.current, (message) => {
          if (!cancelled) setError(message)
        })
        sceneRef.current = instance
        setReady(true)
      } catch (cause) {
        console.error('Chiefmind 3D software preview could not initialize:', cause)
        if (!cancelled) setError('3D preview unavailable. Check WebGL support or try another browser.')
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      void initialize()
    }, { rootMargin: '200px' })
    if (hostRef.current) observer.observe(hostRef.current)
    return () => {
      cancelled = true
      observer.disconnect()
      sceneRef.current = null
      instance?.dispose()
    }
  }, [])

  useEffect(() => {
    sceneRef.current?.setPaused(reducedMotion)
  }, [reducedMotion, ready])

  return (
    <section className="data-explorer" aria-labelledby="software-title">
      <div className="data-explorer-stage">
        <div className="data-explorer-copy">
          <h2 id="software-title">AI-powered software systems</h2>
          <p className="data-explorer-description">Intelligent software built around your data / hardware.</p>
          <a href="#contact">Explore the possibilities <ArrowUpRight size={17} aria-hidden="true" /></a>
        </div>
        <div className="data-explorer-visual">
          <div className="data-explorer-canvas" ref={hostRef} aria-hidden="true" />
          {!ready && !error ? <p className="data-explorer-loading" role="status">Preparing 3D view...</p> : null}
          {error ? <p className="data-explorer-error" role="alert">{error}</p> : null}
        </div>
      </div>
    </section>
  )
}
