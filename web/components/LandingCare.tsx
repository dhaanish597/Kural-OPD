"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "./LandingCare.module.css";

const ROLES = [
  { title: "Patient", view: "Kiosk", action: "Open patient kiosk", href: "/kiosk" },
  { title: "Nurse", view: "Patient queue", action: "Open nurse queue", href: "/nurse" },
  { title: "Doctor", view: "Encounter summary", action: "Choose an encounter", href: "/nurse" },
] as const;

function PatientPreview() {
  return <div className={styles.patientPreview}>
    <span aria-hidden="true" className={styles.miniMic}>◉</span>
    <p lang="ta">என்ன பிரச்சனைன்னு உங்க வார்த்தையிலேயே சொல்லுங்க.</p>
    <small>Speak in your own words. Confirm or correct the spoken read-back.</small>
  </div>;
}

function NursePreview() {
  return <div className={styles.staffPreview}>
    <div className={styles.record}><strong>12</strong><div><b>Example intake</b><small>Cough · two days</small></div><span>Awaiting doctor</span></div>
    <p>New intakes join the queue. Matching red flags appear in the nurse’s alert list.</p>
  </div>;
}

function DoctorPreview() {
  return <div className={styles.staffPreview}>
    <dl><div><dt>Concern</dt><dd>Cough</dd></div><div><dt>Duration</dt><dd>Two days · patient corrected</dd></div><div><dt>Medication</dt><dd>Missed tablet · name unclear</dd></div></dl>
    <p>The doctor can review the original words and audio before drafting Tamil advice.</p>
  </div>;
}

function TeamBridge() {
  const [active, setActive] = useState(0);
  const role = ROLES[active];
  return <section className={styles.team} id="care-team" aria-labelledby="care-team-title">
    <div className={styles.heading}>
      <h2 id="care-team-title">One story.<br />Three points of care.</h2>
      <p>From the kiosk to the nurse’s queue and into the consultation, each person sees the part of the story they need.</p>
    </div>
    <div className={styles.bridge}>
      <div className={styles.bridgeArt} aria-hidden="true"><div /><div /><div /></div>
      <div className={styles.console}>
        <div className={styles.roleSwitch} role="group" aria-label="Choose a workflow preview">
          {ROLES.map(({ title }, index) => <button key={title} type="button" aria-pressed={index === active} onClick={() => setActive(index)}>{title}</button>)}
        </div>
        <div className={styles.preview} key={role.title}>
          <div className={styles.previewTitle}><b>{role.view}</b><span>Illustrative preview</span></div>
          {active === 0 ? <PatientPreview /> : active === 1 ? <NursePreview /> : <DoctorPreview />}
          <Link href={role.href} className={styles.previewLink} prefetch={false}>{role.action} <span aria-hidden="true">↗</span></Link>
        </div>
      </div>
    </div>
  </section>;
}

function SafetyPreview() {
  const [flag, setFlag] = useState(false);
  return <section className={styles.safety} aria-labelledby="safety-title">
    <div className={styles.safetyCopy}>
      <h2 id="safety-title">When the nurse<br />needs to know.</h2>
      <p>A fixed set of red-flag rules checks the transcript and its English gloss. A match interrupts the intake and alerts the nurse for review.</p>
      <small>Clinical judgment stays with the care team.</small>
    </div>
    <div className={styles.safetyDemo} data-flag={flag}>
      <header><h3>Red-flag rule preview</h3><span>Illustrative examples</span></header>
      <div className={styles.examples} role="group" aria-label="Compare rule examples">
        <button type="button" aria-pressed={!flag} onClick={() => setFlag(false)}>Cough</button>
        <button type="button" aria-pressed={flag} onClick={() => setFlag(true)}>Chest pain</button>
      </div>
      <div className={styles.ruleFlow}>
        <p lang="ta" key={String(flag)}>{flag ? "நெஞ்சு வலிக்குது" : "மூணு நாளா இருமல் இருக்கு."}</p>
        <span className={styles.ruleLine} aria-hidden="true"><i /></span>
        <strong role="status">{flag ? "Intake interrupted · nurse alerted" : "No rule matched · intake continues"}</strong>
      </div>
    </div>
  </section>;
}

export function LandingCare() {
  return <><TeamBridge /><SafetyPreview /></>;
}
