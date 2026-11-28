# Asset manifest

- Landing waveform and branching paths: original inline SVG/CSS in `web/components/HomeLanding.tsx` and `HomeLanding.module.css`; no external asset license applies.
- Interface icons: inline SVG and text drawn in existing project components.
- Typography: browser/system serif and sans-serif fallbacks; no font files or remote font dependencies were added. Tamil glyph coverage depends on the device's fonts.
- Existing `web/public/images/kural-voice-portrait.png` predates this work and is not used by the redesigned landing.
- Screenshot fixtures: synthetic or unavailable states only. `simulated-kiosk` captures are produced by the existing mocked Playwright suite. No patient data or live audio.
- No additional libraries added. Existing package licenses are in their respective package distributions.
