# Immersive landing review

## Artwork and interaction

The hero uses the project’s supplied Temple Dawn panorama. The character conversion keeps the older woman facing into the scene, the gopuram at the right, the overhead canopy, and the signal originating at the speaker’s lips. The reduced palette favors forest, warm gold, and coral. The original dawn colors reappear through the liquid lens. Mobile keeps both principal subjects in the crop. The previous landing capture showed a small framed procedural scene and click-through workflow. The new landscape is full bleed, with the real role links in its first viewport.

`Kural_ASCII_Studio.html` supplied cloud, hill, palm, portrait, bridge, waveform, and ribbon assets. Those layers are cached as WebP character art. The foreground wave and pointer particles use Canvas 2D. A small offscreen canvas softens the lens edge and composites the matching illustration with speed-dependent distortion. The main art stays visible before JavaScript loads. Hover loads the reveal image on demand. Keyboard and touch use the labeled button. The page pause control and reduced-motion preference provide the static reading path.

The sticky workflow uses six stages and 18 scroll beats. Cursors mark specific transcript fragments, check findings and connect information. The sample shows the transcript scan before extraction, the English gloss scan after extraction, a spoken Tamil correction and confirmation, a generated English summary, and review of Tamil advice. All names, scenario values and previews are fictional. The advice visualization includes the doctor’s original instruction, the Tamil draft, its back-translation and the approval step. The role previews and rule examples are local presentation state.

## Three Playwright refinement passes

| Pass | Observations and changes |
| --- | --- |
| 1 | The forest field preserved the composition, but the gopuram and portrait needed stronger glyphs and the lens edge appeared angular. The pinned workbench also left a large blank band. |
| 2 | Rebalanced glyph contrast, added a mobile-resolution panorama, softened the lens, expanded the workbench, and improved Tamil line breaks and cursor placement. A short-height browser sweep caught clipped role links and a sticky panel that needed an earlier static fallback. |
| 3 | Added compact landscape hero spacing, confirmed both subjects at 375 px, kept cursor labels clear of approval text, verified page-wide pause, and inspected the role bridge, alert preview and closing animation. The standalone Docker runner now includes the public artwork. |

The Temple Dawn image and the repository’s previous landing screenshot were available for direct inspection. The second separately attached design reference was unavailable in this session.

## Verification on 29 November 2026

| Check | Observed result |
| --- | --- |
| `npm run typecheck` and Node 20 `npm run build` | Passed. Next.js reported 122 kB first-load JavaScript for `/`. |
| `docker build --tag kural-landing-design:preview web` | Passed using `node:20-alpine`. Production container returned HTTP 200 for `/` and the hero WebP. |
| `npm run test:coverage` | 69 passed. `web/lib` line coverage was 93.7%. |
| `python -m pytest --cov=app --cov-report=term` under Python 3.12 | 95 passed, 2 skipped, 93% coverage. |
| `E2E_BASE_URL=http://127.0.0.1:3210 npm run test:e2e` | 17 passed, 1 skipped. The local API used an isolated seeded Postgres cluster. The browser used simulated microphone data in the existing kiosk tests. |
| Staff PIN on a separate local configuration | Nurse and Doctor links reached the existing PIN prompt. The API returned 401 for the incorrect test PIN and 200 for the correct PIN. Selecting a queue row opened the existing doctor card. |
| Browser checks | All role links fit at 375×667, 1440×900, 1366×650, 844×390 and 568×320. The journey advanced and reversed at 375 and 1440 px. The landing requested no microphone access. |
| Animation sample | In local 1440×900 Chromium, the visible lens moved 387 sampled canvas pixels and changed aspect ratio from 1.40 to 1.78 during a pointer jump. Across 160 animation frame intervals under pointer activity, p95 was 16.7 ms with zero intervals over 33.4 ms. |

The preview is at `http://127.0.0.1:3210`. Screenshots for all three passes, final captures and the silent browser recording live in the sandbox’s ignored `.landing-evidence/` directory. Real microphone and provider calls, browser coverage beyond Chromium, and physical mobile performance were outside these checks.

Implementation references include [Wispr Flow](https://wisprflow.ai/), [Liquid Cursor Reveal](https://www.framer.com/marketplace/components/liquid-cursor-reveal/), [AI Agent Animation](https://www.framer.com/marketplace/components/ai-agent-animation/), [Agent Cursor Swarm](https://www.framer.com/marketplace/components/agent-cursor-swarm/), [agent-build](https://magnoscg.github.io/agent-build/), [swarm-page-builder](https://github.com/TejasLamba2006/swarm-page-builder), [MDN Canvas compositing](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Compositing), and [Next.js standalone output](https://nextjs.org/docs/app/api-reference/config/next-config-js/output).

## Readability and motion follow-up

The current hero keeps the illustration reveal on hover and tap. The caption, reveal button and strip below the hero were removed. The larger role buttons remain in the first viewport. Desktop buttons are 94 px tall and the two-row 375 px layout uses 72 px targets. The journey retains its six stages and uses a static version on very narrow screens and with reduced motion.

The nurse and doctor bridge uses the same liquid painter with a separate pair of matching images. The scroll-linked waveform runs from the hero to the closing, and the existing motion control pauses it. Related voice-product references included [Typeless](https://www.typeless.com/) and [Superwhisper](https://superwhisper.com/). The illustrations remain Kural artwork.
