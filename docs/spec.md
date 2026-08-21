# Product specification

## Users and job

The primary user is a host running a small, in-person blind tasting without a
specialized lab system. They need to prepare, print, collect, and summarize the
study while keeping product identity hidden from participants.

## Supported study types

### Triangle

Exactly two samples are presented three times per panelist, with one sample
appearing twice and the other once. The six sequences `AAB`, `ABA`, `BAA`,
`BBA`, `BAB`, and `ABB` are assigned as evenly as the panel size permits.
Analysis reports correct odd-sample selections and the exact upper-tail
probability under a random-choice probability of one third.

### Rank

Two to nine samples are each presented once. Serving orders use Williams
designs: one Latin square for an even sample count and two for an odd count.
Complete blocks are balanced by position and first-order carryover; partial
blocks are explicitly reported as partial. Analysis reports rank totals,
average rank, first-place votes, and position-level summaries.

## Input contract

A UTF-8 JSON object contains:

- `title`: non-empty study title;
- `type`: `triangle` or `rank`;
- `seed`: non-empty reproducibility seed;
- `panelists`: integer from 1 to 200;
- `samples`: two objects for triangle, two to nine for rank, each with a unique
  machine-safe `id` and non-empty `label`;
- `prompt`: non-empty instruction shown on ballots.

The total number of servings must not exceed the 900 available three-digit
codes. Unknown fields are rejected so misspellings fail visibly.

## Command contract

```text
sipshuffle check <study.json>
sipshuffle build <study.json> --out <directory>
sipshuffle analyze <responses.csv> --plan <host/plan.json> --out <directory>
sipshuffle demo <triangle|rank> --out <directory>
```

Commands write only beneath the explicit output directory. Invalid input exits
non-zero with a direct message. Existing output files are replaced only when
the command is rerun against the same explicit output directory.

## Build output contract

```text
<out>/
  host/
    plan.json
    pour-sheet.csv
    host-key.html
  participants/
    ballots.html
    responses.csv
  receipt.json
```

Only files below `host/` may contain sample IDs or labels. Participant files
contain panelist IDs, blind codes, participant-facing title/instructions, and
response fields only. Hosts must keep the title and prompt neutral rather than
placing sample truth in those intentionally visible fields.
HTML is self-contained and printable; no remote scripts, fonts, or tracking.

## Analysis output contract

```text
<out>/
  results.json
  results.html
```

Responses must contain exactly one row for every planned panelist. Codes must
belong to that panelist, triangle selections must contain one code, and ranked
responses must contain each assigned code exactly once.

## Success criteria

1. The same valid input and seed produce byte-identical output.
2. Triangle sequence counts differ by at most one.
3. Complete Williams blocks pass position and first-order carryover checks.
4. Blind codes are unique across a study and never start with zero.
5. Participant projections introduce none of the sample IDs or labels.
6. Example studies build and analyze from the packaged CLI.
7. Unit, integration, security-boundary, and package smoke tests pass in CI.
8. A public GitHub release contains the installable tarball and checksum.

## Explicit non-goals for v0.1.0

- accounts, cloud sync, collaboration, or a web backend;
- AI-generated tasting notes or product recommendations;
- power/sample-size claims, equivalence claims, or lab accreditation;
- arbitrary experimental designs or spreadsheet-format import.
