# SipShuffle

[![CI](https://github.com/KanadeK/sipshuffle/actions/workflows/ci.yml/badge.svg)](https://github.com/KanadeK/sipshuffle/actions/workflows/ci.yml)
[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](LICENSE)
[![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-315c3a.svg)](https://nodejs.org/)

**Turn one JSON file into a reproducible, printable blind tasting — then analyze the returned CSV locally.**

SipShuffle handles the operational details that make informal sensory tests easy
to spoil: serving-order effects, revealing labels, duplicate codes, mismatched
response sheets, and hand-calculated results. It works offline, has no runtime
dependencies, and creates separate host and participant folders.

[中文说明](README.zh-CN.md) · [Product spec](docs/spec.md) ·
[Methods and limits](docs/methods.md) · [Troubleshooting](docs/troubleshooting.md)

## What actually works

- Triangle studies use all six `AAB/ABA/BAA/BBA/BAB/ABB` patterns as evenly as
  the panel size permits.
- Ranked-sample studies use Williams designs that balance positions and
  first-order carryover in complete blocks.
- Every serving receives a unique, non-leading-zero three-digit blind code.
- Host truth is projected separately from printable participant ballots.
- Completed triangle responses receive an exact binomial upper-tail result;
  ranked responses receive average ranks, rank totals, first-place votes, and
  position breakdowns.
- The same configuration and seed produce byte-identical plans.

There is no account, server, tracker, AI tasting note, or hidden network call.

## Five-minute run

Requirements: Node.js 22 or newer.

```bash
git clone https://github.com/KanadeK/sipshuffle.git
cd sipshuffle
npm ci
node bin/sipshuffle.js demo triangle --out build/my-first-tasting
```

Open these files locally:

- `build/my-first-tasting/host/host-key.html` — the private pour key;
- `build/my-first-tasting/participants/ballots.html` — printable ballots;
- `build/my-first-tasting/participants/responses.csv` — the collection template.

Keep the entire `host/` folder away from participants.
The study title and prompt are intentionally printed on every ballot, so keep
those two fields neutral and do not put a sample ID or label in them.

## Build your own study

Start from [examples/triangle-coffee.json](examples/triangle-coffee.json) or
[examples/rank-water.json](examples/rank-water.json):

```json
{
  "title": "Did the roast change?",
  "type": "triangle",
  "seed": "coffee-roast-2026-08",
  "panelists": 12,
  "samples": [
    { "id": "current-roast", "label": "Current production roast" },
    { "id": "candidate-roast", "label": "Candidate lower-energy roast" }
  ],
  "prompt": "Which coded cup is different from the other two?"
}
```

Validate and build it:

```bash
node bin/sipshuffle.js check study.json
node bin/sipshuffle.js build study.json --out build/session
```

After the tasting, enter responses in the generated CSV and analyze them against
the matching host plan:

```bash
node bin/sipshuffle.js analyze build/session/participants/responses.csv \
  --plan build/session/host/plan.json \
  --out build/results
```

The output contains `results.json` for machines and `results.html` for people.

## Generated kit

```text
build/session/
├── host/
│   ├── plan.json          # source of truth used for analysis
│   ├── pour-sheet.csv     # one row per physical serving
│   └── host-key.html      # printable private key
├── participants/
│   ├── ballots.html       # one printable page per panelist
│   └── responses.csv      # fill this after the tasting
└── receipt.json           # design and count summary
```

Rebuilding into the same explicit output directory replaces these named files.
Changing the configuration or seed creates a different plan; do not analyze an
old response sheet with a new plan.

## Commands

```text
sipshuffle check <study.json>
sipshuffle build <study.json> --out <directory>
sipshuffle analyze <responses.csv> --plan <host/plan.json> --out <directory>
sipshuffle demo <triangle|rank> --out <directory>
sipshuffle --help
```

The package also exports its validated design, plan, rendering, and analysis
functions for Node.js applications. See [src/index.js](src/index.js).

## Acceptance

One command runs boundary checks, 24 unit/integration tests, both end-to-end
example studies, a real `npm pack`, a clean tarball install, and an installed-CLI
demo:

```bash
npm run verify
```

Successful output includes:

```text
SIPSHUFFLE_ACCEPTANCE=PASS triangle=9/12 rank=bold>light>still
SIPSHUFFLE_PACKAGE_SMOKE=PASS package=sipshuffle-0.1.0.tgz
```

If it fails, follow [docs/troubleshooting.md](docs/troubleshooting.md) from the
first failing command rather than deleting outputs or changing the seed.

## Method boundary

SipShuffle implements practical randomization and descriptive/statistical
summaries. It does not choose a sample size, establish equivalence, estimate
practical importance, or certify a study against ISO/ASTM requirements. Triangle
tests can also be unsuitable for products with strong carryover or lingering
flavors. Read [docs/methods.md](docs/methods.md) before interpreting a result.

## Why this project

The pre-build collision scan rejected several ideas that already had direct
open-source equivalents. The closest SipShuffle results were small treatment
sequence generators and full professional sensory suites; none of the checked
projects provided this dependency-free, printable, end-to-end workflow. The
dated evidence and the limits of that conclusion are in
[docs/competitor-scan.md](docs/competitor-scan.md).

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) for the test-first workflow. Please report
security issues privately through the repository's Security tab as described in
[SECURITY.md](SECURITY.md).

MIT licensed.
