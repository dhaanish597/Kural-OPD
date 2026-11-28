"use client";

import { useState } from "react";
import styles from "./HomeLanding.module.css";

const steps = [
  { label: "Speak", title: "A story, in their own words.", detail: "A patient speaks Tamil, Tanglish or English through the kiosk. Kural asks for spoken consent first.", visual: "VOICE INPUT", example: "Tamil / Tanglish / English" },
  { label: "Transcribe", title: "Speech becomes text.", detail: "The recorded turn is transcribed so the intake can move forward, while the original audio remains available.", visual: "TRANSCRIPTION", example: "The patient’s words, captured" },
  { label: "Understand", title: "A few thoughtful questions.", detail: "Information is structured and follow-up questions adapt to what has already been shared.", visual: "STRUCTURED INTAKE", example: "Concern  ·  duration  ·  history" },
  { label: "Confirm", title: "The patient has the last word.", detail: "Kural reads back its understanding. The patient can confirm it or correct a field by voice.", visual: "SPOKEN READ-BACK", example: "Listen  →  confirm or correct" },
  { label: "Hand off", title: "A clearer place to begin.", detail: "The doctor sees an English summary, unclear fields, red flags and the original patient voice.", visual: "DOCTOR SUMMARY", example: "Context with the original voice" },
  { label: "Share", title: "The conversation continues.", detail: "The doctor reviews a Tamil advice draft and its English back-translation before sharing a link or QR code.", visual: "DOCTOR-REVIEWED ADVICE", example: "Tamil text and audio" },
];

export function LandingJourney() {
  const [active, setActive] = useState(0);
  const step = steps[active];
  return <section className={styles.journey} id="journey"><div className={styles.journeyHeading}><div><p className={styles.kicker}>FOLLOW THE LISTENING LINE</p><h2>From voice<br /><em>to understanding.</em></h2></div><p>Explore an illustrative journey through Kural. This is an example of the workflow, not a live transcription.</p></div>
    <div className={styles.journeyPanel}><div className={styles.stepList} aria-label="Illustrative workflow steps">{steps.map((item, index) => <button key={item.label} type="button" className={active === index ? styles.stepActive : undefined} aria-pressed={active === index} onClick={() => setActive(index)}><span>0{index + 1}</span>{item.label}<span aria-hidden="true">↗</span></button>)}</div>
      <div className={styles.stepDetail} aria-live="polite"><div className={styles.stepMeta}><span>ILLUSTRATIVE EXAMPLE</span><span>0{active + 1} / 06</span></div><div className={styles.stepBody}><span className={styles.stepNumber}>0{active + 1}</span><h3>{step.title}</h3><p>{step.detail}</p></div><div className={styles.stepVisual}><span>{step.visual}</span><strong>{step.example}</strong><svg viewBox="0 0 180 26" aria-hidden="true"><path d="M0 13h22l5-7 6 14 7-18 6 22 6-17 6 12 5-6h117" /></svg></div></div>
    </div>
  </section>;
}
