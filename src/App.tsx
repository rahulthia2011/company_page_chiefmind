import { Suspense, lazy, useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { ArrowRight } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button-variants'
import './App.css'

const loadAboutPage = () => import('@/pages/AboutPage')
const loadContactPage = () => import('@/pages/ContactPage')

const AboutPage = lazy(loadAboutPage)
const ContactPage = lazy(loadContactPage)
type Page = 'home' | 'about' | 'contact'

const starColors = ['#ffffff', '#ededed', '#d9d9d9', '#e8e8e8', '#d6d6d6'] as const
const BACKGROUND_STAR_COUNT = 640

const buildBackgroundStars = () =>
  Array.from({ length: BACKGROUND_STAR_COUNT }, () => {
    const depth = Math.random()
    const size = depth > 0.94 ? Math.random() * 1.5 + 1.2 : Math.random() * 0.95 + 0.45
    const opacity = depth > 0.94 ? Math.random() * 0.28 + 0.72 : Math.random() * 0.5 + 0.28

    return {
      color: starColors[Math.floor(Math.random() * starColors.length)],
      delay: Math.random() * -8,
      duration: Math.random() * 5 + 4,
      opacity,
      size,
      x: Math.random() * 100,
      y: Math.random() * 100,
    }
  })

const backgroundStars = buildBackgroundStars()
const backgroundStarLayers = Array.from({ length: 8 }, (_, layer) => {
  const stars = backgroundStars.filter((_, index) => index % 8 === layer)
  return {
    '--star-delay': `${stars[0].delay}s`,
    '--star-duration': `${stars[0].duration}s`,
    boxShadow: stars.flatMap((star) => {
      const position = `${star.x}cqw ${star.y}cqh`
      const color = `${star.color}${Math.round(star.opacity * 255).toString(16).padStart(2, '0')}`
      return [
        `${position} 0 ${(star.size - 1) / 2}px ${color}`,
        `${position} ${star.size * 2.7}px ${(star.size - 1) / 2}px ${color}`,
      ]
    }).join(','),
  } as CSSProperties
})

const constellationStars = [
  { centerX: 142, centerY: 94, radius: 4.2 },
  { centerX: 216, centerY: 122, radius: 3.7 },
  { centerX: 290, centerY: 92, radius: 4.7 },
  { centerX: 364, centerY: 126, radius: 3.8 },
  { centerX: 438, centerY: 105, radius: 3.4 },
  { centerX: 308, centerY: 168, radius: 3.5 },
  { centerX: 276, centerY: 224, radius: 4 },
  { centerX: 318, centerY: 288, radius: 4.3 },
  { centerX: 392, centerY: 328, radius: 3.7 },
  { centerX: 188, centerY: 198, radius: 3.2 },
  { centerX: 236, centerY: 250, radius: 3.3 },
  { centerX: 412, centerY: 190, radius: 3.5 },
  { centerX: 488, centerY: 300, radius: 3.2 },
]

const getCurrentPage = (): Page => {
  if (typeof window === 'undefined') {
    return 'home'
  }

  switch (window.location.hash) {
    case '#home':
      return 'home'
    case '#about':
      return 'about'
    case '#contact':
      return 'contact'
    default:
      return 'home'
  }
}

function App() {
  const [page, setPage] = useState<Page>(getCurrentPage)

  const handleInternalNavigation = (event: React.MouseEvent<HTMLDivElement>) => {
    const link = (event.target as Element).closest('a[href^="#"]')
    const hash = link?.getAttribute('href')

    if (!hash) {
      return
    }

    event.preventDefault()

    if (window.location.hash !== hash) {
      window.history.pushState(null, '', hash)
    }

    setPage(getCurrentPage())
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  useEffect(() => {
    const handleHashChange = () => {
      setPage(getCurrentPage())
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    window.addEventListener('hashchange', handleHashChange)

    const preloadPages = () => {
      loadAboutPage()
      loadContactPage()
    }

    let idleId: number | undefined
    let preloadTimeout: number | undefined

    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(preloadPages, { timeout: 1500 })
    } else {
      preloadTimeout = window.setTimeout(preloadPages, 800)
    }

    return () => {
      if (idleId !== undefined) {
        window.cancelIdleCallback?.(idleId)
      }

      if (preloadTimeout !== undefined) {
        window.clearTimeout(preloadTimeout)
      }

      window.removeEventListener('hashchange', handleHashChange)
    }
  }, [])

  const isHomePage = page === 'home'
  const isAboutPage = page === 'about'
  const isContactPage = page === 'contact'

  return (
    <div className="site-shell" onClick={handleInternalNavigation}>
      <div className="bg-layer" aria-hidden="true">
        <div className="star-field">
          <div className="random-stars">
            {backgroundStarLayers.map((style, index) => (
              <span
                className="background-star"
                key={index}
                style={style}
              />
            ))}
          </div>
          <div className="bright-star star-a" />
          <div className="bright-star star-b" />
          <div className="bright-star star-c" />
          <div className="bright-star star-d" />
          <div className="bright-star star-e" />
          <div className="bright-star star-f" />
          <div className="bright-star star-g" />
          <div className="bright-star star-h" />
          <div className="bright-star star-i" />
          <div className="bright-star star-j" />
          <div className="milky-dust" />
          {page === 'home' ? (
            <svg className="constellation" viewBox="0 0 620 420" role="img">
              <path className="constellation-line line-one" d="M142 94 L216 122 L290 92 L364 126 L438 105" />
              <path className="constellation-line line-two" d="M290 92 L308 168 L276 224 L318 288 L392 328" />
              <path className="constellation-line line-three" d="M216 122 L188 198 L236 250 L318 288" />
              <path className="constellation-line line-four" d="M364 126 L412 190 L392 328 L488 300" />
              <g className="constellation-stars">
                {constellationStars.map((star) => (
                  <g
                    className="constellation-star"
                    key={`${star.centerX}-${star.centerY}`}
                  >
                    <circle
                      className="constellation-star-core"
                      cx={star.centerX}
                      cy={star.centerY}
                      r={star.radius}
                    />
                  </g>
                ))}
              </g>
            </svg>
          ) : null}
        </div>
      </div>

      <header className="site-header">
        <a className="brand-mark" href="#home" aria-label="Chiefmind home">
          Chiefmind
        </a>
        <nav className="top-nav" aria-label="Primary navigation">
          <a className={`nav-tab${isHomePage ? ' nav-tab-active' : ''}`} href="#home" aria-current={isHomePage ? 'page' : undefined}>Home</a>
          <a className={`nav-tab${isAboutPage ? ' nav-tab-active' : ''}`} href="#about" aria-current={isAboutPage ? 'page' : undefined}>About Us</a>
          <a className={`nav-tab${isContactPage ? ' nav-tab-active' : ''}`} href="#contact" aria-current={isContactPage ? 'page' : undefined}>Contact</a>
        </nav>
      </header>

      <main className={`content${isAboutPage ? ' content-about' : ''}`} id="home">
        {isHomePage ? (
          <div className="page-fade-left">
            <h1 className="hero-title">
              Where <span className="text-highlight">intelligent systems</span> take shape
            </h1>
            <div className="hero-copy">
              <p className="lead">
                We develop high-trust digital systems that connect data, actions,
                operations
              </p>

              <div className="cta-row">
                <a className={buttonVariants({ variant: 'default', size: 'lg' })} href="#contact">
                  Reach out <ArrowRight size={16} />
                </a>
                <a className={buttonVariants({ variant: 'outline', size: 'lg' })} href="#about">
                  View capabilities
                </a>
              </div>
            </div>
          </div>
        ) : null}

        {isAboutPage ? (
          <Suspense fallback={null}>
            <div className="page-fade-left"><AboutPage /></div>
          </Suspense>
        ) : null}

        {isContactPage ? (
          <Suspense fallback={null}>
            <div className="page-fade-left"><ContactPage /></div>
          </Suspense>
        ) : null}
      </main>
    </div>
  )
}

export default App
