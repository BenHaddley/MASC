# Session handover

## Current release

Worktree and public repository use main. The [site](https://benhaddley.github.io/MASC/) is hosted by [BenHaddley/MASC](https://github.com/BenHaddley/MASC) through a GitHub Pages environment. The canonical student path is the overview, [Foundations](https://benhaddley.github.io/MASC/#/lesson/f1), [heading lab](https://benhaddley.github.io/MASC/#/lab) and [capstone](https://benhaddley.github.io/MASC/#/lesson/l26). The original MIT class has grouped handouts. The course splits them across 64 independent study units and 26 calendar sessions.

Start with [test results](TEST_RESULTS.md), [feature status](DEVELOPMENT_PLAN.md) and [lesson evidence](COURSE_COVERAGE.md). Keep [compatibility](SOFTWARE_COMPATIBILITY.md) and [source notes](CONTENT_SOURCES.md) with the course. Milestones include the source map at 197f2ef, the initial lessons and native models at 1992b19, first published course at d9cb58d and extended walkthroughs at f86e2cb. See main for the latest diagram corrections.

## Working on the site

- Use Node 24 or a compatible newer release and npm ci. Source lives under src. The static hash router and Vite base must both keep /MASC/. Run npm run dev for local editing. Build before using the ZIP or testing service-worker behaviour.
- Keep progress keys stable. src/store.ts owns local storage, JSON transfer and review scheduling. Existing data belongs to the user. Test in isolated browser contexts. Reload after a service worker has installed when verifying a change on a previously visited device.
- Course source is in src/content. Each Markdown unit has a stable heading key. steps.txt contains its three teaching stages and an applied problem. handbook.ts adds reference comparisons. assessment.ts holds new end-of-module problems. resources.ts contains media, terminology and platform notes. Run python3 scripts/coverage.py after changing the handout mapping.
- Player.tsx manages speech event ownership. Its cancellation token prevents an old callback from advancing a new selection. Diagram.tsx maps each stage onto physical time and honours reduced motion. A full speech run takes several minutes. Use a production snapshot that stays unchanged for the entire run.
- models.ts advances the 2D teaching world at 0.25 s and records environmental data once per second. controller.ts evaluates a small arithmetic grammar and a 20 Hz heading model. Ocean.tsx renders the procedural vehicle. Trace.tsx shows the most recent simulated samples. Browser downloads and the independent Python mission have different schemas. Only the browser report goes into analyse.py or the course upload.
- The distributable source is in public/kit. The build creates its ZIP and a versioned static cache. The upstream MOOS tree and generated files remain outside the repository. Follow the [kit guide](public/kit/README.md) to compile it. On a machine with those tools on PATH, scripts/native.py launches isolated test missions and stops their processes.
- Unit checks, the production build, Playwright and the separate all-lessons script are documented in TEST_RESULTS.md. Pushes to main deploy through .github/workflows/pages.yml, except root Markdown-only commits. The workflow also supports manual dispatch. No application credentials are stored in the site.

## Open evidence and limitations

- A private recording cannot be evaluated from its title. The old video list is preserved in the coverage register. Public replacements are distinct and credited. Recheck Vimeo playback from a regular viewer session if the host permits it. Keep alternative diagrams available even when external playback works.
- Classroom-specific software, group coordination and field launches use original teaching substitutes. Native C++ and local MOOS were tested on Apple Silicon. Independent testing of the full native stack on other operating systems, Goby, physical modems and a second machine remains open. No exercises require a live vehicle.
- Preserve the distinction between objective coverage and formal academic equivalence. A subject lecturer could further audit original grading expectations. Browser speech can be suspended by the operating system. Real-voice testing covered the full introductory module, plus a shorter Safari trial. Background playback on locked mobile hardware is unverified.
- Watch the Node runtime notices for the official Pages actions and update when supported by upstream. The bundle warnings reflect the offline lesson corpus, mathematical rendering and lazy WebGL dependency.
