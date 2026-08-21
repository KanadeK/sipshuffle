# Security policy

## Supported versions

Security fixes are provided for the latest released minor line.

## Reporting

Please use **Report a vulnerability** in the GitHub repository's Security tab so
details are not exposed in a public issue. Include the affected command, minimal
reproduction, impact, and version. Do not include real tasting identities or
unredacted host plans.

## Local trust model

SipShuffle makes no network requests and executes no content from study files.
It treats JSON, CSV, labels, prompts, and host plans as external input. Generated
HTML escapes that text, and generated CSV neutralizes cells beginning with common
spreadsheet-formula characters.

`host/` artifacts deliberately contain sample truth. Their confidentiality is
an operational responsibility: restrict access until response collection is
complete. The title and prompt are participant-facing input and must remain
neutral. Blind codes are not cryptographic credentials.
