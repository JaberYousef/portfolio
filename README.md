# Yousef Jaber · Portfolio

I built this site to let visitors try my software and see how I test it. The homepage features ORBIT and links to DraftAnime. The résumé download is served from `public/YousefJaber_Resume.pdf`.

## Explore ORBIT

I built ORBIT to understand how much an operator can trust a measurement when packets stop arriving. The [guided investigation](src/app/orbit/Replay.tsx) follows a single aircraft whose last known voltage stays on screen while its position changes. Compare packet age and sequence with a second aircraft before diagnosing the battery.

The website replays a recorded simulation and runs browser exercises. It has no connection to a private telemetry feed. Fleet Watch and the simulator run separately.

## Local review

Use Node 24 and Python 3.12. Install dependencies with `npm ci`, run `npm run build`, then start `python preview.py`. Open [the homepage](http://127.0.0.1:4192/) or [the investigation](http://127.0.0.1:4192/orbit/tutorial/).

The static export includes the résumé, nine ORBIT pages, offline replay assets and [media notices](public/orbit-credits.txt). The intro and film need a connection. The simulation exercises use synthetic data.

## Checks

The full-length fallback video is stored in three parts under `media/`. Next.js assembles the file locally and verifies its SHA-256 before serving or exporting it. Edit the source parts when replacing the film. The generated file in `public/film/` is ignored.

Run `npm run build:release` for lint, static export, replay checks and the media review. The [workflow](.github/workflows/orbit.yml) also tests page navigation, training, film playback and phone layouts. The [media manifest](tools/media-rights.json) records exact source references, asset digests and dependencies. Resolve any failed review before deployment.
