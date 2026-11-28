"use client";

import { useState } from "react";
import styles from "./HomeLanding.module.css";

const steps = [
  { label: "Speak", title: "A story, in their own words.", detail: "A patient speaks Tamil, Tanglish or English through the kiosk. Kural asks for spoken consent first.", visual: "VOICE INPUT", example: "Tamil / Tanglish / English", glyph: "குரல்" },
  { label: "Transcribe", title: "Speech becomes text.", detail: "The recorded turn is transcribed so the intake can move forward, while the original audio remains available.", visual: "TRANSCRIPTION", example: "The patient’s words, captured", glyph: "அ ஆ இ" },
  { label: "Understand", title: "A few thoughtful questions.", detail: "Information is structured and follow-up questions adapt to what has already been shared.", visual: "STRUCTURED INTAKE", example: "Concern  /  duration  /  history", glyph: "≡ ≡ ≡" },
  { label: "Confirm", title: "The patient has the last word.", detail: "Kural reads back its understanding. The patient can confirm it or correct a field by voice.", visual: "SPOKEN READ-BACK", example: "Listen  →  confirm or correct", glyph: "↺" },
  { label: "Hand off", title: "A clearer place to begin.", detail: "The doctor sees an English summary, unclear fields, red flags and the original patient voice.", visual: "DOCTOR SUMMARY", example: "Context with the original voice", glyph: "EN" },
  { label: "Share", title: "The conversation continues.", detail: "The doctor reviews a Tamil advice draft and its English back-translation before sharing a link or QR code.", visual: "DOCTOR-REVIEWED ADVICE", example: "Tamil text and audio", glyph: "தமிழ்" },
];

function JourneySignal({ step }: { step: number }) {
  const patterns = ["···:|!|:···:||:···", "··:a:a:·:அ:·:a:a:··", "···:≡:··:≡:··:≡:···", "···:|:···↺···:|:···", "··:≡:··:EN:··:≡:··", "···:|!|:··தமிழ்··:|:··"];
  return <span className={styles.signalAscii} aria-hidden="true" key={step}>{patterns[step]}</span>;
}

export function LandingJourney() {
  const [active, setActive] = useState(0);
  const step = steps[active];
  return <section className={styles.journey} id="journey"><div className={styles.sectionNumber}>02 <span>THE LISTENING LINE</span></div><div className={styles.journeyHeading}><h2>From a spoken story<br /><em>to shared understanding.</em></h2><p>Follow the journey from patient to care team and back again. This is an illustrative example, not live transcription.</p></div>
    <div className={styles.journeyPanel}><div className={styles.stepList} aria-label="Illustrative workflow steps">{steps.map((item, index) => <button key={item.label} type="button" className={active === index ? styles.stepActive : undefined} aria-pressed={active === index} onClick={() => setActive(index)}><span>0{index + 1}</span>{item.label}<span aria-hidden="true">↗</span></button>)}</div>
      <div className={styles.stepDetail} aria-live="polite"><div className={styles.stepMeta}><span>ILLUSTRATIVE EXAMPLE</span><span>0{active + 1} / 06</span></div><div className={styles.stepBody}><span className={styles.stepNumber}>0{active + 1} / {step.visual}</span><h3>{step.title}</h3><p>{step.detail}</p></div><div className={styles.stepVisual}><span className={styles.stepGlyph} aria-hidden="true">{step.glyph}</span><div><span>{step.visual}</span><strong>{step.example}</strong></div><JourneySignal step={active} /></div></div>
    </div>
  </section>;
}
