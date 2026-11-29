# Design research

## The design problem

Kural is an OPD intake prototype for Tamil and Tanglish speakers. A patient speaks one turn at a time; the app reads information back for confirmation, shares a structured English summary and original voice evidence with a doctor, and delivers doctor-reviewed Tamil advice. A nurse needs urgent alerts to dominate the queue. Design must make that handoff legible without suggesting diagnosis, clinical validation, guaranteed emergency detection, or live processing where an illustration is used.

The implementation plan and the current code are the product authority; older strategy and hackathon documents supply background. Field research and human voice testing are still pending in the project handoff. No patient quotes, adoption claims, or clinical outcomes are invented for this design.

## Reference study

On 29 November 2026, desktop pages were opened in headless Chromium at 1440 × 1000 and their rendered screenshots inspected. These are visual observations, not endorsements, claims of partnership or assets to copy.

| Reference | Observation | Useful principle for Kural |
| --- | --- | --- |
| [Wispr Flow](https://wisprflow.ai/) | Warm off-white ground, an unusually direct serif headline, and a continuous line of text emerging from a small audio icon. Product action is immediately clear. | Use a single signal path to explain speech becoming information. Make the primary action unmistakable. |
| [Granola](https://www.granola.ai/) | A large editorial headline is balanced against an immediately recognizable note interface. Typography carries hierarchy without an ornate backdrop. | Pair expressive landing typography with a grounded product artifact, not a generic dashboard collage. |
| [Heidi](https://www.heidihealth.com/) | Calm clinical positioning and a central product demonstration are visible together; restrained controls sit inside a generous presentation. | Separate the story of assistance from the clinical interface and retain human review as a visible step. |
| [Superwhisper](https://superwhisper.com/) | The speech action is explained in a few words with a human profile in a dramatic high-contrast composition. | Let the human voice be the subject; avoid ambiguous decorative 3D objects. The dark treatment is less suitable for Kural's low-literacy kiosk. |
| [Linear](https://linear.app/) | Only the navigation rendered in this headless capture; no further visual conclusions were drawn. | Do not infer details of animation or page layout from a partially loaded page. |

The browser surface was unavailable in this environment, so these reference captures used local Playwright with an installed Chromium. Screenshots are temporary research artifacts, not a set of copied site assets. Motion and mobile layouts of these references were not independently reviewed.

## Three directions considered

1. **The listening line**: paper and ink editorial typography; one signal travels from voice waveform to clear clinical fields and back to Tamil advice. Large Tamil is real content, not ornament. The line provides continuity across a journey with distinct patient, nurse and doctor roles. This scales down to lightweight SVG/CSS and accommodates state-driven feedback.
2. **The clinic notebook**: a warm printed-record metaphor with ruled notes and margin annotations. It is familiar and makes evidence easy to trace, but an entirely paper-based system risks looking like paperwork rather than a voice-first product.
3. **The sound chamber**: an immersive dark stage and sculptural acoustic object. It can communicate voice elegantly but risks suggesting continuous listening, makes the kiosk feel less welcoming and adds visual and rendering complexity for low-cost devices.

**Selected direction: the listening line**, with the notebook's evidence hierarchy. The expressive surface belongs to the landing page; clinical workflows use the same ink, paper, accents and line language with much less decoration. The core idea is the transformation and return of information, not a waveform that claims to be a live transcript.

## Product and safety implications

- The example journey must be explicitly labelled as illustrative; interaction with it must never request a microphone or imply it is transcribing the visitor.
- Clinical interfaces favor stable locations, explicit labels, text-backed states and a strong urgency hierarchy over scroll effects or ornamental motion.
- A doctor reviews the back-translation and advice before sending. Represent uncertainty and missing data distinctly from a confirmed negative.
- A fixed red-flag lexicon drives escalation; the interface must not suggest that all emergencies are detected or promise safety.
- Wispr Flow is acknowledged as a hackathon organizer only; it is not represented as the speech provider or a medical partner.
