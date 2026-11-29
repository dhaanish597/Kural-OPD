"use client";

import { WorkBench } from "./landing-journey/WorkBench";
import { adviceEn, adviceTa, chapters, correctionTa, sentenceEn, tamilFragments } from "./landing-journey/story";
import { useScrollChapter } from "./landing-journey/useScrollChapter";
import styles from "./LandingJourney.module.css";

function JourneyText() {
  const examples = [
    <p key="speech" lang="ta">{tamilFragments.join(" ")}</p>,
    <p key="transcript">{sentenceEn}</p>,
    <p key="safety">No rule matched in this example. Extracted fields are cough, three days, and a missed tablet.</p>,
    <p key="confirm"><strong>Patient confirmation</strong> · <span lang="ta">{correctionTa}</span> The patient confirms two days.</p>,
    <p key="summary">Cough for two days. Tablet missed yesterday; medication name unclear. Original audio attached.</p>,
    <p key="advice"><span lang="ta">{adviceTa}</span> {adviceEn}</p>,
  ];
  return <ol className={styles.textSteps}>
    {chapters.map((chapter, index) => <li key={chapter.label}>
      <span className={styles.stepIndex}>0{index + 1}</span>
      <div><h3>{chapter.title}</h3><p>{chapter.detail}</p>{examples[index]}</div>
    </li>)}
  </ol>;
}

function StepRail({ stage }: { stage: number }) {
  return <ol className={styles.rail} aria-label="Six stages of the illustrative intake">
    {chapters.map((chapter, index) => <li key={chapter.label} aria-current={stage === index ? "step" : undefined} data-reached={index <= stage}>
      <span aria-hidden="true" className={styles.railPoint} /><span>{chapter.label}</span>
    </li>)}
  </ol>;
}

export function LandingJourney() {
  const { track, pinned, stage, beat } = useScrollChapter();
  const chapter = chapters[stage];
  return <section id="journey" className={styles.journey} data-stage={stage} data-beat={beat} aria-labelledby="journey-title">
    <header className={styles.intro}>
      <h2 id="journey-title">Follow the voice.</h2>
      <p>One fictional intake through the eyes of the patient, the care team and the tools between them.</p>
    </header>
    <div className={styles.track} ref={track} data-testid="journey-track">
      <div className={styles.pinned} ref={pinned} data-testid="journey-pinned">
        <div className={styles.chapter}>
          <div className={styles.chapterCopy} key={stage}>
            <p className={styles.chapterNumber}>0{stage + 1} <span>/ 06</span></p>
            <h3>{chapter.title}</h3>
            <p>{chapter.detail}</p>
          </div>
          <StepRail stage={stage} />
        </div>
        <WorkBench stage={stage} beat={beat} />
      </div>
    </div>
    <div className={styles.static}><JourneyText /></div>
    <details className={styles.readable}><summary>Read the full example <span aria-hidden="true">+</span></summary><JourneyText /></details>
    <noscript><style>{`.${styles.track}, .${styles.readable} { display: none } .${styles.static} { display: block }`}</style></noscript>
  </section>;
}
