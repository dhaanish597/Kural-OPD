# Asset manifest

- Landing waveform and branching paths: original inline SVG/CSS in `web/components/HomeLanding.tsx` and `HomeLanding.module.css`; no external asset license applies.
- Interface icons: inline SVG and text drawn in existing project components.
- Typography: browser/system serif and sans-serif fallbacks for Latin text. Tamil uses Noto Sans Tamil and Noto Serif Tamil from Google Fonts (SIL Open Font License), loaded in `web/app/layout.tsx`.
- The app screens reuse `landing/hills-glyph.webp` as a faint texture along the bottom of the patient stage.
- Removed on 30 Nov 2026 because nothing referenced them: `kural-voice-portrait.png`, `landing/bridge-glyph.webp`, `landing/doctor-glyph.webp`, `landing/ribbon-glyph.webp`, `landing/waveform-glyph.webp`.
- Screenshot fixtures: synthetic or unavailable states only. `simulated-kiosk` captures are produced by the existing mocked Playwright suite. No patient data or live audio.
- No additional libraries added. Existing package licenses are in their respective package distributions.

## Immersive landing assets

The local project inputs `Kural_ASCII_Studio.html` and `Voice of Heritage_ Temple Dawn-1.png` supplied the artwork in `web/public/images/landing/`. The Temple Dawn scene is encoded as desktop and mobile character art plus an on-demand illustrated layer. The Studio supplied the character-art layers for the patient, doctor, hills, clouds, palms, bridge, waveform and ribbon. The project supplies the imagery, and the landing requires no additional runtime package. The original source inputs stay local.

The readability follow-up adds paired care-team bridge images assembled from the same Studio portraits and signal artwork. The matching image loads on the first hover or tap.
