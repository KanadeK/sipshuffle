# Troubleshooting and repair flow

Start with the first failing command. SipShuffle intentionally fails fast, so a
later error is often only a consequence of the first one.

## 1. Confirm the runtime

```bash
node --version
npm --version
```

Node.js must be 22 or newer. Install a supported Node release, remove the local
`node_modules/` directory if it came from an older runtime, and run `npm ci`.

## 2. Validate the study before building

```bash
node bin/sipshuffle.js check study.json
```

Common failures:

- `Unknown study field`: fix the misspelled or unsupported key; do not silently
  delete a field whose meaning you still need.
- `Triangle studies require exactly two samples`: provide exactly two distinct
  sample objects.
- `Rank studies require from two to nine samples`: split a larger tasting into
  a deliberately designed session.
- `requires ... servings; three-digit codes support at most 900`: reduce the
  panel or sample count. SipShuffle will not reuse a code to hide overflow.
- `Sample IDs must be unique`: give each product a distinct lowercase ID.

After editing, rerun `check`; do not proceed until it reports `Valid`.

## 3. Repair response/plan mismatches

- `Expected N response rows`: begin again from the generated response template
  and include one row for every planned panelist.
- `Missing response for P...` or `Duplicate response for P...`: correct the
  panelist ID column; do not renumber the host plan.
- `Code ... was not assigned`: the response probably belongs to another plan or
  contains a transcription error. Compare it with that panelist's printed
  ballot and the matching host plan.
- `must rank each assigned code exactly once`: enter every code once, from best
  to worst, joined with `>`.
- Header errors: preserve the generated three-column header exactly. Notes that
  contain commas must stay quoted by the CSV editor.

If the seed, samples, panel size, or type changed after printing, rebuild the
whole kit and recollect responses. Do not edit `host/plan.json` by hand.

## 4. Isolate a repository verification failure

`npm run verify` runs four gates. Run the first failed gate alone:

```bash
npm run check
npm test
npm run acceptance
npm run package:smoke
```

- A named test failure is a code or fixture regression; fix that behavior and
  rerun the named test file before the full suite.
- `SIPSHUFFLE_ACCEPTANCE` failures mean an example no longer builds, analyzes,
  or preserves the host/participant boundary.
- `SIPSHUFFLE_PACKAGE_SMOKE` failures mean the tarball omitted something or the
  installed entry point cannot run. Inspect `package.json` `files` and `bin`.
- Permission errors require a writable checkout and system temporary directory;
  the smoke script already uses its own npm cache and does not need admin rights.

## 5. CI and release repair

Reproduce CI locally with `npm ci` followed by `npm run verify`. Fix and commit
the first failure, push, and wait for the default-branch CI run to pass. Do not
create or move a release tag while CI is red.

If the tag workflow fails before release creation, delete the failed remote tag
only if no release was published, fix the cause, rerun `npm run verify`, and tag
the corrected commit. If a release already exists, publish a new patch version
instead of replacing assets silently.
