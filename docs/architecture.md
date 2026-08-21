# Architecture

SipShuffle is a Node.js 22+ ESM package with no runtime dependencies. The CLI is
a thin adapter around exported library functions.

```text
JSON / CSV boundary
       |
       v
validate + parse ----> deterministic design ----> artifact rendering
                              |                         |
                              v                         v
                         host plan              HTML / CSV / JSON
                              |
                              v
                       response analysis
```

## Modules

- `src/config.js`: JSON boundary validation.
- `src/random.js`: seeded pseudo-random generator and blind-code allocation.
- `src/designs.js`: triangle and Williams sequence construction.
- `src/plan.js`: immutable, serializable study-plan assembly.
- `src/render.js`: escaped HTML and spreadsheet-safe CSV artifacts.
- `src/analyze.js`: response validation and study summaries.
- `src/cli.js`: argument parsing, filesystem reads/writes, and exit behavior.

Pure modules do not touch the filesystem. Only the CLI adapter reads external
input or writes to the user-selected directory. Errors cross that boundary
unchanged and cause a non-zero exit.

## Trust and disclosure boundary

Participant output is derived from a redacted projection, never by deleting
fields from a serialized host plan. User-controlled text is HTML-escaped and
CSV cells that spreadsheet software could treat as formulas are prefixed with
an apostrophe. No input is executed and generated HTML contains no script.

## Statistical boundary

Williams construction follows the public `crossdes` implementation and is
verified structurally in tests. The triangle statistic is the upper tail of a
binomial distribution with `p = 1/3`. Reports describe the result as a signal,
not as proof of practical importance, similarity, or professional compliance.
