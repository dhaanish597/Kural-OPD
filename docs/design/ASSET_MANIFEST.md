# Asset manifest

- Landing waveform and branching paths: original inline SVG/CSS in `web/components/HomeLanding.tsx` and `HomeLanding.module.css`; no external asset license applies.
- Interface icons: inline SVG and text drawn in existing project components.
- Typography: browser/system serif and sans-serif fallbacks; no font files or remote font dependencies were added. Tamil glyph coverage depends on the device's fonts.
- Existing `web/public/images/kural-voice-portrait.png` predates this work and is not used by the redesigned landing.
- Screenshot fixtures: synthetic or unavailable states only. `simulated-kiosk` captures are produced by the existing mocked Playwright suite. No patient data or live audio.
- No additional libraries added. Existing package licenses are in their respective package distributions.

## Immersive landing assets

The local project inputs `Kural_ASCII_Studio.html` and `Voice of Heritage_ Temple Dawn-1.png` supplied the artwork in `web/public/images/landing/`. The Temple Dawn scene is encoded as desktop and mobile character art plus an on-demand illustrated layer. The Studio supplied the character-art layers for the patient, doctor, hills, clouds, palms, bridge, waveform and ribbon. The project supplies the imagery, and the landing requires no additional runtime package. The original source inputs stay local.

The readability follow-up adds paired care-team bridge images assembled from the same Studio portraits and signal artwork. The matching image loads on the first hover or tap.
