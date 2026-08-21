# Contributing

SipShuffle favors small, test-backed changes. Node.js 22 or newer is required.

```bash
npm ci
npm run verify
```

For behavior changes:

1. add or update a focused test and observe it fail for the intended reason;
2. implement the smallest change that satisfies the contract;
3. run the focused test, then `npm run verify`;
4. update the relevant specification or method note when the public contract
   changes.

Do not commit `build/`, tarballs, dependency directories, real participant data,
or host plans from private studies. Synthetic fixtures belong in `examples/`.

Changes to randomization or analysis must retain deterministic fixtures and add
an invariant test. Please keep pull requests narrow and describe the observable
user outcome, test evidence, and any interpretation tradeoff.
