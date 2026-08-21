# Implementation plan

## Phase 1: contracts and core designs

- Define validated input and serializable plan contracts.
- Test deterministic randomization, blind codes, triangle balance, and Williams
  balance before implementing them.

## Phase 2: usable tasting kit

- Render host-only and participant-only artifacts.
- Exercise escaping, CSV spreadsheet safety, and disclosure separation.
- Expose `check`, `build`, and `demo` through the packaged CLI.

## Phase 3: closed-loop analysis

- Parse and validate completed response CSV files.
- Produce machine-readable and printable triangle/rank reports.
- Add filled example responses and end-to-end acceptance fixtures.

## Phase 4: release closure

- Add bilingual usage documentation, contributor/security policies, CI, and a
  tag-driven release workflow.
- Run tests, package dry-run, tarball install smoke test, secret scan, and
  contributor attribution check.
- Publish the public repository and v0.1.0 release, then verify online CI and
  release assets before notification.
