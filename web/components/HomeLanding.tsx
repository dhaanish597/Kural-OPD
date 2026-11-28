import Link from "next/link";
import { AsciiScene } from "./AsciiScene";
import { LandingJourney } from "./LandingJourney";
import styles from "./HomeLanding.module.css";

function Brand() {
  return <Link href="/" className={styles.brand} aria-label="Kural OPD home"><span className={styles.brandIcon} aria-hidden="true">க</span><span>Kural <small>OPD</small></span></Link>;
}

function Hero() {
  return <section className={styles.hero}>
    <div className={styles.heroCopy}>
      <p className={styles.kicker}><span className={styles.dot} /> MADE FOR THE WAY TAMIL NADU SPEAKS</p>
      <h1>Care begins<br />with <em>your voice.</em></h1>
      <p className={styles.lede}>Speak naturally in Tamil, Tanglish or English. Kural helps turn your words into a clearer English handoff for your care team.</p>
      <div className={styles.actions}><Link className={styles.primary} href="/kiosk">Start voice intake <span aria-hidden="true">↗</span></Link><a className={styles.secondary} href="#journey">Explore the journey <span aria-hidden="true">↓</span></a></div>
      <p className={styles.smallNote}><span aria-hidden="true">✳</span> A voice-first OPD intake prototype. A clinician remains in control.</p>
    </div>
    <div className={styles.heroArt}>
      <AsciiScene />
    </div>
  </section>;
}

function Context() {
  return <section className={styles.context} id="why-voice"><div className={styles.sectionNumber}>01 <span>THE FIRST CONVERSATION</span></div><div className={styles.contextHeading}><h2>Before the<br />consultation, <em>there is a story.</em></h2><p>Not everyone arrives ready to fill in a form. For many Tamil-first speakers, the clearest way to share a concern is simply to say it.</p></div><div className={styles.contextBand}><span lang="ta">சொல்லுங்க.</span><span className={styles.contextLine} aria-hidden="true" /><p>Speak in your own words.<br /><strong>The care team gets the context.</strong></p></div></section>;
}

function CareTeam() {
  return <section className={styles.team} id="care-team"><div className={styles.sectionNumber}>03 <span>ONE JOURNEY, THREE PERSPECTIVES</span></div><div className={styles.teamIntro}><h2>A little more room<br /><em>to listen.</em></h2><p>One patient story travels through the clinic, with the right context for each person along the way.</p><Link className={styles.teamLink} href="/nurse">Open the care team view <span aria-hidden="true">↗</span></Link></div>
    <div className={styles.teamRows}><article><span>01 / PATIENT</span><h3>Speak, hear, confirm.</h3><p>A single tap starts the conversation. Follow-up questions adapt, then a spoken read-back invites a correction.</p></article><article><span>02 / NURSE</span><h3>See who needs attention.</h3><p>A live queue keeps arrivals visible. A red-flag match interrupts the intake and alerts the nurse.</p></article><article><span>03 / DOCTOR</span><h3>Keep the original voice.</h3><p>The English summary sits alongside the patient’s words and audio. The doctor reviews Tamil advice before sharing it.</p></article></div>
  </section>;
}

function Safety() {
  return <section className={styles.safety}><div><p className={styles.kicker}>A CAREFUL PARTNERSHIP</p><h2>Designed to assist.<br /><em>Never to decide.</em></h2></div><div className={styles.safetyContent}><p>AI helps understand and structure what was said. A separate, deterministic red-flag check can interrupt intake and alert a nurse.</p><p className={styles.safetyCallout}>Kural does not diagnose, prescribe or replace a doctor. A red-flag check is not a guarantee that every emergency will be detected.</p></div></section>;
}

export function HomeLanding() {
  return <main className={styles.shell}><nav className={styles.nav} aria-label="Main navigation"><Brand /><div className={styles.navLinks}><a href="#why-voice">Why voice</a><a href="#journey">How it works</a><a href="#care-team">For care teams</a></div><Link href="/kiosk" className={styles.navAction}>Try Kural <span aria-hidden="true">↗</span></Link></nav>
    <Hero /><div className={styles.ribbon} aria-label="From patient voice to doctor-reviewed advice"><span>VOICE IN TAMIL</span><span aria-hidden="true">✳</span><span>CONTEXT IN ENGLISH</span><span aria-hidden="true">✳</span><span>ADVICE BACK IN TAMIL</span></div>
    <Context /><LandingJourney /><CareTeam /><Safety />
    <section className={styles.closing}><div><p className={styles.kicker}>THE FIRST WORD IS THEIRS</p><h2>Every voice deserves<br /><em>to be heard.</em></h2><Link className={styles.lightButton} href="/kiosk">Start voice intake <span aria-hidden="true">↗</span></Link></div><div className={styles.closingArt} aria-hidden="true"><span>குரல்</span><p>VOICE → UNDERSTANDING → CARE</p></div></section>
    <footer className={styles.footer}><Brand /><p>A voice-first OPD intake prototype for Tamil Nadu.<br />Built for India Runs on Voice, organized by Scaler and Wispr Flow.</p><div><Link href="/kiosk">Patient kiosk ↗</Link><Link href="/nurse">Care team ↗</Link></div></footer>
  </main>;
}
