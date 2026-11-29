# Test report

- `npm run typecheck`: passed.
- `npm test`: 69 passed, 12 files. `npm run test:coverage`: 93.7% line coverage for the configured web library scope.
- `npm run build`: passed after final functional integration; landing first-load JS 108 kB as reported by Next.js. This is bundle output, not a Lighthouse performance measurement.
- `npm run test:e2e`: 5 mocked kiosk tests passed, 4 real-stack staff tests skipped. The fake browser mic and mocked API do not verify live speech processing.
- `UV_PROJECT_ENVIRONMENT=.venv312 uv sync --python 3.12 --extra dev && .venv312/bin/pytest -q` from `api`: 95 passed, 2 skipped; no live providers.
- `git diff --check`: passed.
- 30 post-change route/width captures found no document-level horizontal overflow. The offline route captures do not cover populated layouts. Separate synthetic nurse, doctor and advice captures at 375 and 1440 also showed no horizontal overflow.
- Docker Compose clean-start: not run; Docker daemon was not running. No Docker services or existing user workloads were started or modified.
- No live microphone, listened audio, real providers, production database, Lighthouse, automated accessibility audit, or real Android device was tested.
- `npm ci` reported 9 dependency advisories (6 moderate, 1 high, 2 critical); dependencies were not upgraded as part of this design task.
- An earlier Playwright run collided with a simultaneous development server/build and failed; after stopping the development server, a clean production build and full suite produced the results above.
