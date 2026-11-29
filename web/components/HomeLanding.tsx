import Image from "next/image";
import Link from "next/link";
import { AgentWorkflow } from "@/components/VoiceStory";
import { LiquidVoiceReveal } from "@/components/VoiceReveal";
const workflow = [
  { number: "01", title: "Speak naturally", detail: "Tamil, Tanglish, and the words people already use." },
  { number: "02", title: "Hear it back", detail: "A patient-led read-back makes room to correct what was heard." },
  { number: "03", title: "Care starts clearer", detail: "The care team receives a concise, structured handoff." },
];

export function HomeLanding() {
  return (
    <main className="landing-shell">
      <nav className="landing-nav" aria-label="Main navigation">
        <Link className="brand-lockup" href="/" aria-label="Kural OPD home">
          <span className="brand-mark" aria-hidden="true"><span /></span>
          <span><strong>Kural</strong><small>VOICE FOR CARE</small></span>
        </Link>
        <div className="nav-links">
          <a href="#how-it-works">How it works</a>
          <a href="#care-team">For care teams</a>
        </div>
        <Link className="nav-cta" href="/kiosk">Open the kiosk <span aria-hidden="true">↗</span></Link>
      </nav>

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow"><span className="live-dot" /> VOICE-FIRST OPD · TAMIL NADU</p>
          <h1 id="hero-title">Care begins<br />when <em>every voice</em><br />is heard.</h1>
          <p className="hero-intro">A calmer first step into care. Kural helps patients share what they are feeling in Tamil or Tanglish, then gives the care team a clearer place to begin.</p>
          <div className="hero-actions">
            <Link className="button-primary" href="/kiosk">Try the patient kiosk <span aria-hidden="true">↗</span></Link>
            <a className="text-link" href="#how-it-works">See how Kural works <span aria-hidden="true">↓</span></a>
          </div>
          <div className="hero-note"><span className="note-rule" />No forms to fill. No diagnosis from Kural. Just a better conversation starter.</div>
        </div>

        <div className="hero-art" aria-label="Illustration of a spoken voice becoming a care note" role="img">
          <Image className="hero-portrait" src="/images/kural-voice-portrait.png" alt="" fill priority sizes="(max-width: 850px) 100vw, 48vw" />
          <div className="art-topline"><span>ONE VOICE, A CLEARER START</span><span>01 — 03</span></div>
          <svg className="flow-lines" viewBox="0 0 600 440" preserveAspectRatio="none" aria-hidden="true">
            <path d="M-60 308 C 92 255, 132 416, 268 332 S 412 169, 658 225" />
            <path d="M-70 334 C 86 284, 143 438, 279 352 S 420 194, 668 248" />
            <path d="M-75 363 C 92 312, 151 461, 293 373 S 431 221, 668 274" />
          </svg>
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="orbit-label label-tamil"><span lang="ta">தமிழ்</span> <i /></div>
          <div className="orbit-label label-tanglish"><i /> Tanglish</div>
          <div className="voice-core"><div className="core-glyph"><span /><span /><span /><span /><span /><span /><span /></div><small>YOUR VOICE<br />LEADS THE WAY</small></div>
          <div className="signal-card signal-in"><span className="signal-icon">01</span><span><b>Patient speaks</b><small>In their own words</small></span><span className="signal-bars" aria-hidden="true"><i /><i /><i /><i /><i /><i /></span></div>
          <div className="signal-card signal-out"><span className="signal-icon signal-icon-light">02</span><span><b>Care team listens</b><small>With context, not guesswork</small></span><span className="signal-arrow" aria-hidden="true">↗</span></div>
          <div className="art-caption"><span className="caption-dot" /> BUILT FOR THE FIRST MOMENT OF CARE</div>
        </div>
      </section>

      <div className="trust-strip" aria-label="Kural principles">
        <span><b>01</b> Tamil + Tanglish, naturally</span><span><b>02</b> Patient confirms what was heard</span><span><b>03</b> Clinician stays in control</span>
      </div>

      <div className="signal-marquee" aria-label="Speak, understand, prepare, confirm">
        <div className="signal-marquee-track" aria-hidden="true">
          {[0, 1].map((loop) => <span className="signal-marquee-group" key={loop}><span>Speak</span><i /> <span>Understand</span><i /> <span>Prepare</span><i /> <span>Confirm</span><i /> <span lang="ta">குரல்</span><i /></span>)}
        </div>
      </div>

      <section className="workflow-section" id="how-it-works">
        <div className="section-heading"><div><p className="eyebrow">A SMALLER GAP TO CARE</p><h2>From spoken story<br />to a clearer handoff.</h2></div><p>Designed around the way people already communicate, with the clinical team firmly in the loop.</p></div>
        <div className="workflow-grid">
          {workflow.map((step, index) => <article className={`workflow-card workflow-card-${index + 1}`} key={step.number}><div className="workflow-card-top"><span>{step.number}</span><span className="workflow-symbol" aria-hidden="true">{index === 0 ? "〰" : index === 1 ? "↺" : "⌁"}</span></div><h3>{step.title}</h3><p>{step.detail}</p><div className="workflow-line" aria-hidden="true" /></article>)}
        </div>
      </section>

      <section className="voice-story" id="voice-story" aria-labelledby="voice-story-title">
        <div className="voice-story-intro">
          <p className="eyebrow">FROM VOICE TO CONTEXT</p>
          <h2 id="voice-story-title">The story stays<br /><em>the patient&apos;s.</em></h2>
          <p>Every step makes the first conversation clearer without taking it away from the person who came to be heard.</p>
        </div>
        <LiquidVoiceReveal />
        <AgentWorkflow />
      </section>

      <section className="care-section" id="care-team">
        <div className="care-copy"><p className="eyebrow">ONE WORKFLOW, TWO PERSPECTIVES</p><h2>Less repeating.<br /><em>More listening.</em></h2><p>Patients get a voice-first intake. Nurses get a live queue with urgent flags. Doctors get a concise card with the patient&apos;s own words close at hand.</p><Link className="text-link" href="/nurse">Explore the care team view <span aria-hidden="true">↗</span></Link></div>
        <div className="care-preview" aria-label="Care team workflow preview">
          <div className="preview-toolbar"><span className="preview-brand"><span className="brand-mark mini" aria-hidden="true"><span /></span> KURAL / CARE DESK</span><span className="preview-status"><i /> INTAKE FLOW</span></div>
          <div className="preview-body"><div className="preview-rail"><span className="rail-active">01</span><span>02</span><span>03</span></div><div className="preview-content"><small>THE PATIENT&apos;S STORY</small><h3>“It started this morning...”</h3><div className="preview-wave" aria-hidden="true">{Array.from({ length: 34 }, (_, index) => <i key={index} style={{ height: `${14 + ((index * 29 + 17) % 34)}px` }} />)}</div><div className="preview-divider" /><div className="preview-summary"><span>THE NEXT STEP</span><b>Listen. Confirm. Hand off.</b><small>Original voice stays part of the story.</small></div></div></div>
          <div className="preview-footer"><span>VOICE IN, CONTEXT THROUGH</span><span><span lang="ta">தமிழ்</span> · EN</span></div>
        </div>
      </section>

      <section className="closing-cta"><span className="closing-orbit" aria-hidden="true" /><p className="eyebrow">A BETTER FIRST HELLO</p><h2>Let the patient<br />start with their voice.</h2><Link className="button-light" href="/kiosk">Enter the patient kiosk <span aria-hidden="true">↗</span></Link><span className="closing-tamil" aria-hidden="true">குரல்</span></section>

      <footer className="site-footer"><Link className="brand-lockup footer-brand" href="/"><span className="brand-mark" aria-hidden="true"><span /></span><span><strong>Kural</strong><small>VOICE FOR CARE</small></span></Link><p>Built for India Runs on Voice<br />A voice-first OPD intake prototype for Tamil Nadu.</p><div className="footer-links"><Link href="/kiosk">Patient kiosk</Link><Link href="/nurse">Care team</Link></div><span className="footer-mark">A clearer start, together.</span></footer>
    </main>
  );
}
