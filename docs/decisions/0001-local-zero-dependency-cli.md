# ADR 0001: local zero-dependency CLI

- Status: accepted
- Date: 2026-08-21

## Context

The target workflow happens around printed cups and ballots. Accounts and a
backend would add setup, privacy, and maintenance costs without improving the
core experiment. Reproducibility and easy installation matter more.

## Decision

Ship an ESM CLI and library for Node.js 22 or newer, using only built-in runtime
modules. Generate self-contained HTML, CSV, and JSON files locally.

## Consequences

- A study can be created offline and inspected with ordinary tools.
- The npm tarball is small and has no production dependency supply chain.
- PDF export is delegated to the browser print dialog.
- Rich multi-user workflows remain intentionally out of scope.
