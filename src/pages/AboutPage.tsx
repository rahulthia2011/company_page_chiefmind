import { ArrowDown, ArrowUpRight } from 'lucide-react'
import SoftwareSection from '@/components/SoftwareSection'
import { buttonVariants } from '@/components/ui/button-variants'
import './AboutPage.css'

export default function AboutPage() {
  return (
    <section className="about-page" aria-labelledby="about-title">
      <header className="about-hero">
        <div className="about-hero-grid">
          <h1 id="about-title">Complex world.<br /><span>Clearer possibilities.</span></h1>
          <div className="about-hero-copy">
            <p>We build intelligent systems around the way your world actually works.</p>
            <p>Not another tool to work around. A thoughtful connection between your data, your people, and the decisions that matter.</p>
            <a className="about-text-link" href="#contact">Bring us your hard problem <ArrowUpRight size={18} aria-hidden="true" /></a>
          </div>
        </div>
        <div className="about-hero-footnote">
          <span>Built for the uncommon. Designed for the everyday.</span>
          <span>Discover Chiefmind <ArrowDown size={15} aria-hidden="true" /></span>
        </div>
      </header>

      <SoftwareSection />

      <section className="about-story" aria-labelledby="about-story-title">
        <div className="about-story-intro">
          <p className="about-eyebrow">A little about us</p>
          <h2 id="about-story-title">Good technology<br />starts with listening.</h2>
          <div>
            <p>Chiefmind began with a simple observation: the hardest problems are rarely caused by a lack of tools. They come from tools that do not understand the people using them.</p>
            <p>So we build for the unusual operating models, the messy data, hardware integration and the decisions that deserve more than a template. We take complexity seriously, without making the experience feel complicated.</p>
          </div>
        </div>
      </section>

      <section className="about-invitation" aria-labelledby="about-invitation-title">
        <div>
          <p className="about-eyebrow">Something in mind?</p>
          <h2 id="about-invitation-title">Big question.<br />Small first step.</h2>
          <p>Tell us what you are working through. We will start by listening.</p>
        </div>
        <div className="about-invitation-actions">
          <a className={buttonVariants({ variant: 'default', size: 'lg' })} href="#contact">Start a conversation <ArrowUpRight size={18} aria-hidden="true" /></a>
        </div>
      </section>
    </section>
  )
}
