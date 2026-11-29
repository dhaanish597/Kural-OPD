"use client";

import { useEffect, useRef, useState } from "react";

const workflowAgents = [
  { className: "agent-listen", label: "Speech", note: "Keeps the patient's words", number: "01" },
  { className: "agent-context", label: "Context", note: "Structures details to confirm", number: "02" },
  { className: "agent-safety", label: "Safety", note: "Checks fixed urgent-signal rules", number: "03" },
  { className: "agent-handoff", label: "Handoff", note: "Prepares a clinician summary", number: "04" },
];

function WorkflowAgents() {
  return (
    <div className="agent-stage" aria-label="Illustrative explanation of Kural's voice intake workflow">
      <div className="agent-route" aria-hidden="true"><span /><span /><span /><span /></div>
      <article className="agent-input-card">
        <span className="reveal-label">PATIENT VOICE · EXAMPLE</span>
        <p lang="ta">“மூணு நாளா தலைவலி மற்றும் காய்ச்சல் இருக்கு.”</p>
        <div className="agent-audio-wave" aria-hidden="true">{Array.from({ length: 28 }, (_, index) => <i key={index} style={{ "--wave-height": `${9 + ((index * 19 + 11) % 25)}px` } as React.CSSProperties} />)}</div>
        <span className="agent-card-foot">Tamil · original words retained</span>
      </article>
      <div className="agent-selection selection-one" aria-hidden="true">தலைவலி</div>
      <div className="agent-selection selection-two" aria-hidden="true">3 days</div>
      <div className="mobile-context-card" aria-hidden="true"><span>02 / CONTEXT</span><b>Headache · Fever</b><b>3 days</b></div>
      <div className="agent-safety-card"><span className="safety-symbol" aria-hidden="true">✓</span><span><b>Rule-based safety screen</b><small>Urgent phrase matches escalate to a nurse</small></span></div>
      <article className="agent-handoff-card">
        <div className="handoff-card-head"><span>CLINICIAN HANDOFF</span><span className="handoff-ready"><i /> READY TO REVIEW</span></div>
        <div className="handoff-card-row"><span>Patient&apos;s words</span><b lang="ta">தலைவலி · காய்ச்சல்</b></div>
        <div className="handoff-card-row"><span>Duration</span><b>3 days</b></div>
        <div className="handoff-card-confirm"><span aria-hidden="true">✓</span> Confirmed by patient before handoff</div>
      </article>
      {workflowAgents.map((agent) => (
        <div className={`workflow-agent ${agent.className}`} key={agent.number}>
          <span className="agent-cursor" aria-hidden="true"><i /></span>
          <span className="agent-tag"><b>{agent.number} / {agent.label}</b><small>{agent.note}</small></span>
        </div>
      ))}
    </div>
  );
}

export function AgentWorkflow() {
  const [isActive, setIsActive] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !("IntersectionObserver" in window)) {
      setIsActive(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setIsActive(true);
      observer.disconnect();
    }, { threshold: 0.18, rootMargin: "0px 0px -8% 0px" });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="story-beat agent-beat" aria-labelledby="agents-title">
      <div className="story-beat-heading agent-heading">
        <span className="story-index">02 / A CLEARER HANDOFF</span>
        <div><h3 id="agents-title">Many careful steps.<br /><em>One human conversation.</em></h3><p>See how voice becomes context, with fixed safety rules and patient confirmation in the loop.</p></div>
      </div>
      <div ref={sectionRef} className={`agent-workflow${isActive ? " is-active" : ""}`} role="group" aria-label="Illustrative explanation of Kural's voice intake workflow">
        <WorkflowAgents />
      </div>
      <p className="agent-disclaimer">An illustration of Kural&apos;s workflow, not a live processing trace. Kural organizes what was heard; clinicians make care decisions.</p>
    </section>
  );
}
