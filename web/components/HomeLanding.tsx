import Link from "next/link";
import type { ReactNode } from "react";
import { AsciiScene } from "./AsciiScene";
import { LandingJourney } from "./LandingJourney";
import { LandingCare } from "./LandingCare";
import { MotionToggle } from "./landing-scene/MotionToggle";
import styles from "./HomeLanding.module.css";

function Brand() {
  return <Link href="/" className={styles.brand} aria-label="Kural OPD home" prefetch={false}>
    <span className={styles.mark} aria-hidden="true" lang="ta">கு</span>
    <strong>Kural<span> OPD</span></strong>
  </Link>;
}

function RoleLinks() {
  const roles = [
    { label: "Patient / Kiosk", href: "/kiosk", tamil: "நோயாளர்", icon: "◉" },
    { label: "Nurse", href: "/nurse", tamil: "செவிலியர்", icon: "✚" },
    { label: "Doctor", href: "/nurse", tamil: "மருத்துவர்", icon: "▤" },
  ];
  return <nav aria-label="Choose your role" className={styles.entries}>
    {roles.map(({ label, href, tamil, icon }) => <Link key={label} href={href} aria-label={label} prefetch={false} className={styles.entry}>
      <span aria-hidden="true" className={styles.entryIcon}>{icon}</span>
      <span className={styles.roleName}><b>{label}</b><small lang="ta">{tamil}</small></span>
      <span className={styles.entryArrow} aria-hidden="true">↗</span>
    </Link>)}
  </nav>;
}

function Hero() {
  return <section className={styles.hero} aria-labelledby="home-hero-title">
    <AsciiScene />
    <div className={styles.heroCopy}>
      <h1 id="home-hero-title">Care begins with <span>your voice.</span></h1>
      <p>Speak in Tamil, Tanglish, or English. Confirm what Kural heard. Give your care team a clearer place to begin.</p>
    </div>
    <RoleLinks />
  </section>;
}

function VoiceThread() {
  return <div className={styles.voiceThread} data-testid="voice-thread" aria-hidden="true"><svg>
    <defs>
      <pattern id="landing-voice-wave" width="36" height="164" patternUnits="userSpaceOnUse">
        <path d="M18 0c0 27 14 35 14 52s-26 22-26 42 12 42 12 70" />
        <path d="M18 0c0 27-7 35-7 52s13 22 13 42-6 42-6 70" />
      </pattern>
      <mask id="landing-voice-mask"><rect width="100%" height="100%" fill="url(#landing-voice-wave)" /></mask>
    </defs>
    <rect width="100%" height="100%" fill="url(#landing-voice-wave)" />
    <g mask="url(#landing-voice-mask)"><rect className={styles.threadSignal} width="100%" height="100%" /></g>
  </svg></div>;
}

function Closing() {
  return <section className={styles.closing} aria-labelledby="closing-title">
    <div className={styles.closingRibbon} aria-hidden="true" />
    <span className={styles.closingTamil} lang="ta" aria-hidden="true">குரல்</span>
    <div className={styles.closingBody}>
      <h2 id="closing-title">Let the first word<br />be theirs.</h2>
      <p>Try the Tamil and Tanglish voice kiosk.</p>
      <Link href="/kiosk" prefetch={false}>Open patient kiosk <span aria-hidden="true">↗</span></Link>
    </div>
  </section>;
}

export function HomeLanding({ serviceStatus }: { serviceStatus?: ReactNode }) {
  return <main className={styles.shell} id="top">
    <nav className={styles.nav} aria-label="Main navigation">
      <Brand />
      <div className={styles.navLinks}><a href="#journey">How it works</a><a href="#care-team">Care teams</a></div>
      <div className={styles.navAside}>
        <span className={styles.navLocale}><span lang="ta">தமிழ்நாடு</span> <span> / </span> Tamil Nadu</span>
        <MotionToggle className={styles.motion} />
      </div>
    </nav>
    <Hero />
    <VoiceThread />
    <LandingJourney />
    <LandingCare />
    <Closing />
    {serviceStatus && <div className={styles.serviceStatus}>{serviceStatus}</div>}
    <footer className={styles.footer}>
      <Brand />
      <p>A voice-first OPD intake prototype for India Runs on Voice.</p>
      <a href="#top">Back to top <span aria-hidden="true">↑</span></a>
    </footer>
  </main>;
}
