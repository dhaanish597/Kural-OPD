import Image from "next/image";
import type { CSSProperties } from "react";
import { CursorOverlay } from "./CursorOverlay";
import { adviceEn, adviceTa, chapters, correctionTa, sentenceEn, tamilFragments } from "./story";
import styles from "./WorkBench.module.css";

const waveform = [7, 12, 8, 23, 40, 32, 53, 79, 44, 66, 90, 58, 39, 66, 52, 26, 39, 20, 29, 15, 9, 19, 10, 5];

function VoiceSignal({ compact = false }: { compact?: boolean }) {
  return <span className={compact ? styles.compactSignal : styles.voiceSignal} aria-hidden="true">
    {waveform.map((height, index) => <i key={index} style={{ "--height": `${height}%`, "--delay": `${index * -55}ms` } as CSSProperties} />)}
  </span>;
}

function Recording() {
  return <div className={styles.recording}>
    <div className={styles.portrait}><Image src="/images/landing/patient-glyph.webp" alt="" fill sizes="(max-width: 600px) 145px, 330px" /></div>
    <div className={styles.soundboard} data-node="wave">
      <p className={styles.kicker}><span className={styles.dot} /> Spoken Tamil</p>
      <VoiceSignal />
      <p className={styles.signalQuote} lang="ta">{tamilFragments.join(" ")}</p>
      <span className={styles.signalEndpoint} data-node="wave-end" />
    </div>
    <p className={styles.recordingCaption}>Original patient voice <span>Illustrated signal</span></p>
  </div>;
}

function Transcript({ stage, beat }: { stage: number; beat: number }) {
  return <div className={styles.paper} data-node="transcript">
    <p className={styles.kicker}>Patient’s words <small>TA</small></p>
    <p className={styles.transcript} lang="ta" aria-label={tamilFragments.join(" ")} data-node="quote">
      {tamilFragments.map((text, index) => <mark key={text} data-node={`fragment-${index}`} data-revealed={stage > 1 || beat >= index} data-selected={stage === 2 || (stage === 1 && index === beat)} data-typing={stage === 1 && index === beat}>{text}</mark>)}
    </p>
    <div className={styles.sourceFoot}>
      <VoiceSignal compact />
      <span data-node="source-audio">Original audio kept</span>
      {stage >= 3 && <span className={styles.receipt} data-node="receipt">{stage > 3 || beat === 2 ? "Confirmed by patient" : "Read-back in progress"}</span>}
    </div>
  </div>;
}

function Field({ name, value, node }: { name: string; value: string; node?: string }) {
  return <div className={styles.field} data-node={node}>
    <dt>{name}</dt>
    <dd>{value}</dd>
  </div>;
}

function Scan({ beat }: { beat: number }) {
  return <div className={styles.result} key="scan">
    <p className={styles.kicker}>Deterministic safety</p>
    <div className={styles.check} data-node="safety"><span aria-hidden="true">✓</span> Transcript scan <strong>No rule matched</strong></div>
    {beat > 0 && <dl className={styles.fields}>
      <Field name="Concern" value="Cough" />
      <Field name="Duration" value="3 days" />
      {beat > 1 && <Field name="Medication" value="Missed yesterday" node="medication" />}
    </dl>}
    {beat > 1 && <div className={styles.check} data-node="gloss"><span aria-hidden="true">✓</span> English gloss scan <strong>No rule matched</strong></div>}
  </div>;
}

function Confirmation({ beat }: { beat: number }) {
  return <div className={styles.result} key="confirmation">
    <p className={styles.kicker}>Patient read-back</p>
    <p className={styles.correction} lang="ta" data-node="readback"><mark data-node="duration">மூணு நாளா</mark> இருமல், நேத்து மாத்திரை எடுக்கல. சரியா?</p>
    {beat > 0 && <p className={styles.correction} lang="ta" data-node="correction">{correctionTa} <span lang="en">No, two days.</span></p>}
    {beat > 1 && <div className={styles.check} data-node="corrected"><span aria-hidden="true">✓</span> <b lang="ta">சரி.</b> Duration confirmed <strong>2 days</strong></div>}
  </div>;
}

function DoctorCard({ beat }: { beat: number }) {
  return <div className={styles.result} key="summary">
    <p className={styles.kicker}>Doctor summary <small>EN</small></p>
    <p className={styles.readback} data-node="summary-grid">Cough for two days</p>
    {beat > 0 && <dl className={styles.fields}>
      <Field name="Duration" value="2 days" />
      <Field name="Missed tablet" value="Yesterday" />
    </dl>}
    {beat > 1 && <div className={styles.check} data-node="unclear"><span aria-hidden="true">?</span> Medication name <strong>Unclear</strong></div>}
    <p className={styles.faint}>Source transcript and audio attached</p>
  </div>;
}

function Advice({ beat }: { beat: number }) {
  return <div className={styles.result} key="advice">
    <p className={styles.kicker}>{["Doctor’s original advice", "Tamil advice · draft", "Tamil advice · reviewed"][beat]} <small>{beat === 0 ? "EN" : "TA"}</small></p>
    {beat === 0
      ? <p className={styles.readback} data-node="draft">{adviceEn}</p>
      : <p className={styles.correction} lang="ta" data-node="draft">{adviceTa}</p>}
    {beat > 0 && <p className={styles.faint} data-node="translation">English back-translation<br /><strong>{adviceEn}</strong></p>}
    {beat === 1 && <div className={styles.check}><span aria-hidden="true">✓</span> Drug names and numbers checked</div>}
    {beat > 1 && <div className={styles.check} data-node="share"><span aria-hidden="true">✓</span> Doctor approved <strong>Tamil text + audio link</strong></div>}
  </div>;
}

function Result({ stage, beat }: { stage: number; beat: number }) {
  switch (stage) {
    case 1: return <div className={styles.gloss}><p className={styles.kicker}>Example translation <small>EN</small></p><p>{sentenceEn}</p></div>;
    case 2: return <Scan beat={beat} />;
    case 3: return <Confirmation beat={beat} />;
    case 4: return <DoctorCard beat={beat} />;
    case 5: return <Advice beat={beat} />;
    default: return null;
  }
}

function AcousticThreads() {
  return <svg className={styles.threads} viewBox="0 0 840 400" preserveAspectRatio="none" aria-hidden="true">
    <path d="M-6 225C124 212 190 328 309 320S437 142 561 160 725 275 843 166" />
    <path d="M-6 213C143 222 188 294 307 310S453 153 567 150 729 263 843 157" />
    <path d="M-6 235C124 199 174 323 319 331S438 134 561 171 714 269 843 177" />
  </svg>;
}

export function WorkBench({ stage, beat }: { stage: number; beat: number }) {
  return <div className={styles.bench} data-testid="journey-bench">
    <div className={styles.benchHeader}><span>From voice to care</span><p><span className={styles.dot} /> Illustrative patient scenario</p></div>
    <div className={styles.workspace} key={stage === 0 ? "recording" : "text"}>
      {stage === 0 ? <Recording /> : <div className={styles.documents}>
        <AcousticThreads />
        <Transcript stage={stage} beat={beat} />
        <Result stage={stage} beat={beat} />
      </div>}
    </div>
    <div className={styles.benchFooter}><span>{chapters[stage].signal}</span>{stage === 0 && <span>Scroll to follow ↓</span>}</div>
    <CursorOverlay stage={stage} beat={beat} />
  </div>;
}
