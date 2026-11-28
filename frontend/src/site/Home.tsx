import { useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, GitBranch, Github, FileCode2, Network, LockKeyhole, Moon, Sun } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { Brand, NetworkArt, SiteFooter } from './Shared'
import { useAuth } from '../auth'
import { useTheme } from './useTheme'
gsap.registerPlugin(ScrollTrigger, useGSAP)
const capabilities = ['Manifest dependencies', 'Repository inventory', 'Infrastructure signals', 'Evidence-led simulation']
const features = [
  { title: 'Read your dependencies.', description: 'See package declarations from JavaScript and Python manifests, tied to a specific commit.', icon: FileCode2 },
  { title: 'Find infrastructure signals.', description: 'Locate container definitions, Terraform files, workflows, and tests in your repository.', icon: Network },
  { title: 'Keep your workspace yours.', description: 'Public or private repositories. Your saved inspection results are visible only to your account.', icon: LockKeyhole },
]
export default function Home() {
  const root = useRef<HTMLDivElement>(null)
  const [expanded, setExpanded] = useState(0)
  const { user } = useAuth()
  const [dark, setDark] = useTheme()
  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.home-entrance', { y: 12, opacity: .2, duration: .55, stagger: .07, ease: 'power3.out' })
      gsap.from('.network-point', { opacity: .2, duration: 1.1, stagger: .1, ease: 'power2.out' })
    })
    media.add('(min-width: 1000px) and (prefers-reduced-motion: no-preference)', () => {
      ScrollTrigger.create({ trigger: '.workflow', start: 'top 110px', end: 'bottom 640px', pin: '.workflow-title', pinSpacing: false })
      gsap.utils.toArray<HTMLElement>('.workflow-step').forEach((card, i, cards) => {
        if (i < cards.length - 1) {
          ScrollTrigger.create({ trigger: card, start: `top ${110 + i * 25}px`, endTrigger: '.workflow', end: 'bottom 640px', pin: true, pinSpacing: false })
          gsap.to(card, { scale: .97, scrollTrigger: { trigger: cards[i + 1], start: 'top 80%', end: 'top 35%', scrub: true } })
        }
      })
    })
    return () => media.revert()
  }, { scope: root })
  return <div ref={root} className="product-site home-page" data-theme={dark ? 'dark' : 'light'}>
    <header className="product-nav route-enter"><Brand /><nav aria-label="Main navigation"><a href="#how-it-works">How it works</a><a href="#simulator">Explore demo <ArrowUpRight size={14} /></a></nav><div className="nav-actions"><button type="button" className="home-theme-toggle" aria-label={dark ? 'Use light theme' : 'Use dark theme'} title={dark ? 'Use light theme' : 'Use dark theme'} onClick={() => setDark(!dark)}>{dark ? <Sun size={19} /> : <Moon size={19} />}</button><a className="quiet-link" href={user ? '#dashboard' : '#login'}>{user ? 'Workspace' : 'Log in'}</a><a className="product-button lime" href={user ? '#dashboard' : '#signup'}>Get started <ArrowRight size={16} /></a></div></header>
    <main className="w-full max-w-full overflow-x-hidden" id="main-content">
      <section className="home-hero">
        <h1 className="home-entrance max-w-6xl">See the impact.<br />Before you ship.</h1>
        <p className="home-entrance">Understand your dependencies.<br className="mobile-break" /> Explore what a change could affect.</p>
        <div className="hero-actions home-entrance"><a className="product-button dark" href={user ? '#dashboard' : '#signup'}>Connect a repository <ArrowUpRight size={18} /></a><a className="product-button outline" href="#simulator">Explore the simulator <ArrowRight size={18} /></a></div>
        <div className="hero-network home-entrance"><NetworkArt /></div>
      </section>
      <div className="capability-strip" aria-label="Product capabilities"><div className="capability-track">{[0, 1].map(copy => <div key={copy} aria-hidden={copy === 1}>{capabilities.map(label => <span key={label}><GitBranch size={17} />{label}</span>)}</div>)}</div></div>
      <section className="feature-section">
        <h2>A little more <span className="inline-server"><img src="/server-stack.webp" alt="" /></span> context.<br />A lot less guesswork.</h2>
        <div className="feature-accordion" style={{ gridAutoFlow: 'dense', gridTemplateColumns: features.map((_, i) => expanded === i ? '1.5fr' : '1fr').join(' ') }}>{features.map(({ title, description, icon: Icon }, i) => <article key={title} className={expanded === i ? 'expanded' : ''} onMouseEnter={() => setExpanded(i)}><button type="button" aria-expanded={expanded === i} aria-controls={`feature-${i}`} onClick={() => setExpanded(i)}><Icon size={27} /><span className="feature-title">{title}</span><ArrowUpRight size={21} /></button><p id={`feature-${i}`} hidden={expanded !== i}>{description}</p></article>)}</div>
      </section>
      <section className="workflow" id="how-it-works"><div className="workflow-title"><h2>From repository<br />to a clearer<br />picture.</h2><p>Start with what your code can tell you. Keep the assumptions visible.</p><a className="quiet-link" href={user ? '#dashboard' : '#signup'}>Open your workspace <ArrowUpRight size={17} /></a></div><div className="workflow-steps">
        <article className="workflow-step"><Github size={29} /><h3>Connect your code.</h3><p>Paste a GitHub URL. For a private repository, provide a token with read-only access. We never execute your code.</p><div className="url-illustration"><Github size={18} /><span>github.com / your-team / your-app</span><ArrowRight size={18} /></div></article>
        <article className="workflow-step"><FileCode2 size={29} /><h3>Read the structure.</h3><p>Inspect manifest dependencies and infrastructure file signals at the default branch’s latest commit. Every report states its coverage.</p><NetworkArt compact /></article>
        <article className="workflow-step lime-step"><GitBranch size={29} /><h3>Explore change impact.</h3><p>Open the separate benchmark simulator to explore infrastructure scenarios, follow dependency paths, and compare mitigations.</p><a className="quiet-link" href="#simulator">Try a scenario <ArrowUpRight size={18} /></a><span className="workflow-note">The simulator uses the participant workbook, not your repository.</span></article>
      </div></section>
      <section className="home-action"><h2>Make your next change<br />an informed one.</h2><div><a className="product-button dark" href={user ? '#dashboard' : '#signup'}>Create your workspace <ArrowUpRight size={18} /></a><p>Public and private GitHub repositories.</p></div></section>
    </main><SiteFooter />
  </div>
}
