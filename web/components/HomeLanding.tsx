import Link from "next/link";
import { LandingJourney } from "./LandingJourney";
import styles from "./HomeLanding.module.css";

function Brand() {
  return <Link href="/" className={styles.brand} aria-label="Kural OPD home"><span className={styles.brandIcon} aria-hidden="true">க</span><span><strong>Kural</strong><small>OPD INTAKE</small></span></Link>;
}

function ListeningLine() {
  return <svg className={styles.listeningLine} viewBox="0 0 620 300" fill="none" aria-hidden="true">
    <path d="M0 150h72c16 0 17-28 28-28s12 56 23 56 12-96 24-96 12 136 25 136 12-96 24-96 12 56 23 56 12-28 28-28h54" />
    <path d="M285 150c70 0 55-91 127-91h208M285 150h335M285 150c70 0 55 91 127 91h208" />
    <circle cx="285" cy="150" r="8" /><circle cx="620" cy="59" r="4" /><circle cx="620" cy="150" r="4" /><circle cx="620" cy="241" r="4" />
  </svg>;
}

function Hero() {
  return <section className={styles.hero}>
    <div className={styles.heroWords}><p className={styles.kicker}>A VOICE-FIRST OPD PROTOTYPE <span> / TAMIL NADU</span></p>
      <h1>Every story<br />starts with <em>a voice.</em></h1>
      <p className={styles.lede}>Patients speak in Tamil, Tanglish or English. Kural helps turn their words into a structured English handoff for the care team.</p>
      <div className={styles.actions}><Link className={styles.primary} href="/kiosk">Start voice intake <span aria-hidden="true">↗</span></Link><a className={styles.secondary} href="#journey">See the journey <span aria-hidden="true">↓</span></a></div>
      <p className={styles.smallNote}>Built to support a conversation, not replace a clinician.</p>
    </div>
    <div className={styles.heroVisual} aria-label="An illustration of a voice becoming a structured handoff" role="img">
      <div className={styles.visualTop}><span>THE LISTENING LINE</span><span>VOICE → CONTEXT</span></div>
      <span className={styles.tamilMark} lang="ta">குரல்</span><span className={styles.visualTranslation}>KURAL / VOICE</span><ListeningLine />
      <div className={styles.visualFields}><span>WHAT WAS SAID</span><span>WHAT TO CLARIFY</span><span>WHAT THE DOCTOR SEES</span></div>
      <div className={styles.visualBottom}><span>ONE PATIENT’S WORDS</span><span>THE BEGINNING OF CARE ↗</span></div>
    </div>
  </section>;
}

function Context() {
  return <section className={styles.context} id="why-voice"><div><p className={styles.kicker}>THE FIRST CONVERSATION</p><h2>Care begins before<br /><em>the consultation.</em></h2></div>
    <div className={styles.contextText}><p>For someone more comfortable speaking Tamil than filling a form, the first step can be the hardest to navigate. A busy care team needs the story without losing the person behind it.</p><p>Kural offers a place to speak naturally, hear the story back, and correct it before the handoff.</p></div>
    <div className={styles.contextFooter}><span>VOICE IN THE PATIENT’S WORDS</span><span className={styles.contextRule} /><span>CONTEXT FOR THE CARE TEAM</span></div>
  </section>;
}

function CareTeam() {
  return <section className={styles.team} id="care-team"><div className={styles.teamIntro}><p className={styles.kicker}>THREE PEOPLE. ONE CONTINUOUS STORY.</p><h2>Different needs.<br /><em>A shared thread.</em></h2><p>The patient’s voice moves through the workflow while each person sees what matters to them.</p></div>
    <div className={styles.teamRows}><article><span>01 / PATIENT</span><h3>Speak, listen, correct.</h3><p>One tap to speak. Short follow-ups adapt to what has been shared, followed by a spoken read-back.</p></article><article><span>02 / NURSE</span><h3>Know who needs attention.</h3><p>A live queue keeps intake status visible. A red-flag match interrupts intake and alerts the nurse.</p></article><article><span>03 / DOCTOR</span><h3>See the story in context.</h3><p>A structured English card sits alongside the original words and audio. The doctor reviews Tamil advice before sharing it by link or QR code.</p></article></div>
    <Link className={styles.teamLink} href="/nurse">Open the care team view <span aria-hidden="true">↗</span></Link>
  </section>;
}

function Safety() {
  return <section className={styles.safety}><div><p className={styles.kicker}>BUILT WITH BOUNDARIES</p><h2>Intelligence with<br /><em>a clear role.</em></h2></div><div className={styles.safetyContent}><p>AI helps understand and structure what was said. A separate, deterministic red-flag check can interrupt the intake and alert a nurse.</p><p className={styles.safetyCallout}>Kural assists communication. It does not diagnose, prescribe or replace a doctor. A red-flag check is not a guarantee that every emergency will be detected.</p></div></section>;
}

export function HomeLanding() {
  return <main className={styles.shell}><nav className={styles.nav} aria-label="Main navigation"><Brand /><div className={styles.navLinks}><a href="#journey">The journey</a><a href="#care-team">For care teams</a></div><Link href="/kiosk" className={styles.navAction}>Open kiosk <span aria-hidden="true">↗</span></Link></nav>
    <Hero /><div className={styles.ribbon}><span>LISTEN</span><span>→</span><span>UNDERSTAND</span><span>→</span><span>CONFIRM</span><span>→</span><span>HAND OFF</span></div>
    <Context /><LandingJourney /><CareTeam /><Safety />
    <section className={styles.closing}><p className={styles.kicker}>THE FIRST WORD IS THEIRS</p><h2>Let the story<br /><em>begin here.</em></h2><Link className={styles.lightButton} href="/kiosk">Start voice intake <span aria-hidden="true">↗</span></Link><span className={styles.closingTamil} lang="ta" aria-hidden="true">குரல்</span></section>
    <footer className={styles.footer}><Brand /><p>A voice-first OPD intake prototype for Tamil Nadu.<br />Built for India Runs on Voice, organized by Scaler and Wispr Flow.</p><div><Link href="/kiosk">Patient kiosk ↗</Link><Link href="/nurse">Care team ↗</Link></div></footer>
  </main>;
}
