# Design system: the listening line

This document describes the intended visual direction and interaction rules. The implementation and visual test report determine which parts are actually present and verified.

## Identity and composition

Kural's recurring motif is a line that changes meaning as it crosses the journey: speech, structured fields, clinician review, and spoken advice. It should provide orientation rather than simulate sensor data. Use asymmetry and editorial scale on the landing page; use calm, consistent alignment and visible information hierarchy on clinical screens. A waveform in the patient control should respond only to actual recorder state or microphone level; any illustrative waveform is labelled as such.

## Color

The implementation plan specifies this palette:

| Role | Color | Use |
| --- | --- | --- |
| Ink | `#1A1A1A` | Primary text and high-contrast surfaces |
| Paper | `#F1F0EC` | Main background |
| Blue | `#0041CA` | Primary interactive emphasis |
| Orange | `#FFA946` | Warm signal accent; do not use alone for alert severity |
| Lavender | `#F0D7FF` | Secondary editorial surface |

Emergency red is separate from decorative accents and paired with explicit language and iconography. Color is never the only way to communicate state. Check each actual foreground/background combination for at least 4.5:1 normal text contrast, and provide visible focus indicators. Pale orange or lavender are surfaces, not small text colors.

## Typography and layout

- Lead with a readable bilingual hierarchy; prefer installed or already bundled Tamil-capable fonts with graceful system fallbacks. Avoid substituting an English display serif for Tamil glyphs without testing rendering.
- Kiosk Tamil body is at least 28 px; spoken captions, permission and urgent messages remain prominent even when the viewport narrows.
- Body text and controls on clinical screens must remain legible at 375 px and under browser zoom. Favor generous line height and avoid dense all-caps labels as the only explanation.
- Use spacing, rules, grouping and typographic contrast before adding another container. A single dominant action anchors patient screens. Queue urgency and the doctor's information hierarchy take precedence over brand expression.
- Scale layouts with fluid widths and meaningful breakpoints. Never crop information or require horizontal scrolling for core tasks.

## Interaction and motion

- Patient: one dominant tap-to-talk target, explicit recording/processing/speaking states, visible permission failure and staff handoff. Keep live feedback connected to actual state and level.
- Nurse: pin urgent alerts and make their status and dismissal unambiguous. Queue updates should not displace an alert unexpectedly.
- Doctor: group complaint, evidence, missing or unclear fields and review actions by purpose. The back-translation and send gate remain in the normal reading path.
- Advice: one clear playback action, large Tamil text, explicit playback and failure feedback, no patient identity.
- Focus, hover and disabled states communicate affordance; focus remains visible with keyboard use. Use native semantics and labels. Do not autoplay audio, acquire microphone permission on the landing page, or make animation a prerequisite for understanding.
- Respect reduced-motion preferences; use short transitions for state changes and avoid continuous decorative motion in clinical workflows. Provide a static lightweight alternative to costly rendering.

## Honesty and evidence

Examples are marked as examples. No real patient information is used in assets or screenshots. Do not infer clinical validation, partnerships, provider performance, emergency detection guarantees or metrics from aesthetic treatments. No visual decision changes consent, safety logic, doctor review or provider behavior.
