# Synthetic clinical visual review

A separate browser review intercepted API calls with explicitly synthetic fixtures at 375 and 1440 px. Screenshots are in `screenshots/synthetic/`; no patient data, provider requests, microphone recording or audio playback were used. Audio IDs are mock identifiers and do not point to real recordings.

- Nurse: a red-flag alert remains above the routine queue and is visually prominent; the routine row switches from a desktop table to a mobile card. Both captured widths fit the viewport.
- Doctor: the populated complaint, duration, severity, medications, missed dose, allergy, unclear field, Tamil quote, audio control and advice composer were visible. At 375 px the panels stack and remain readable; at 1440 px clinical details sit side by side. No horizontal document overflow was detected. The audio control is only a rendering fixture, not playable audio.
- Patient advice: large Tamil text and the playback control are visible, with the control placed before the text on both widths. The mock audio was not played.

This is one inspection, not three complete visual critique/refinement cycles. It does not validate a red-flag doctor card, advice back-translation, QR/sent state, keyboard operation, a real backend or devices. Widths 430, 768, 1024 and 1920 were not captured for these populated synthetic states.
