# Design system: the listening line

This document describes the intended visual direction and interaction rules. The implementation and visual test report determine which parts are actually present and verified.

## Identity and composition

Kural's recurring motif is a line that changes meaning as it crosses the journey: speech, structured fields, clinician review, and spoken advice. It should provide orientation rather than simulate sensor data. Use asymmetry and editorial scale on the landing page; use calm, consistent alignment and visible information hierarchy on clinical screens. A waveform in the patient control should respond only to actual recorder state or microphone level; any illustrative waveform is labelled as such.

## Color

The landing set the palette and the app screens follow it (DECISIONS 22). The tokens live in `web/tailwind.config.ts`; components never hardcode hex values.

**Two surfaces.** The patient's side of Kural (kiosk, public advice page, the doctor's advice composer) sits on the dark forest *stage*, like the landing hero. The clinic's side (nurse queue, doctor card) sits on cream *paper*. Coral marks the patient's turn: the mic button when it is their turn to speak, and their own voice level around it.

| Token | Hex | Use | Measured contrast |
| --- | --- | --- | --- |
| `forest` | `#102b24` | Stage background | cream on forest 13.1:1 |
| `pine` | `#18382d` | Text on paper, staff primary buttons | on cream 11.2:1 |
| `moss` | `#4a6354` | Secondary text on paper, input borders | on cream 5.7:1 |
| `haze` | `#b9c7b4` | Secondary text on the stage | on forest 8.5:1 |
| `cream` | `#f6efdd` | Page paper; main text on the stage | |
| `paper` | `#fbf7ee` | Raised paper surfaces | pine on paper 12.0:1 |
| `rule` | `#ddd5c0` | Hairlines only (decorative) | |
| `coral` | `#efb998` | The one action colour on the stage | forest on coral 8.7:1 |
| `clay` | `#9b4527` | Coral's text-safe partner on paper, focus ring | on cream 5.6:1 |
| `butter` | `#f4d88c` | "Unclear, ask patient" marker | pine on butter 9.2:1 |
| `alarm` | `#b3261e` | Red flags only | cream/white on alarm 6.5:1 |

Emergency red is used for red flags and nothing else, and always comes with words and an icon. Color is never the only way to communicate state: status pills pair a dot with a label. Unclear (butter) is visually distinct from "None reported" (plain text) and "Not recorded" (moss text).

**Type.** Serif display (`Iowan Old Style` stack, shared with the landing) for names, headings and the token number. Kiosk captions and patient-facing Tamil use Noto Serif Tamil so Kural's questions read like print; controls and labels use Noto Sans Tamil and Arial. Sentence case everywhere; no all-caps labels.

**The voice ring.** 48 short bars around the kiosk mic. While recording they draw the last few seconds of the real mic level, newest at the top. Idle and speaking hold still; thinking turns slowly and stops under reduced motion. It never animates on its own.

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
