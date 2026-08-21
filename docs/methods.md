# Methods and interpretation limits

SipShuffle automates a narrow set of designs. It makes their mechanics visible
in the host plan and keeps statistical output deliberately modest.

## Triangle studies

Two products are presented in one of six orders:

```text
AAB  ABA  BAA  BBA  BAB  ABB
```

SipShuffle shuffles the six-pattern block from the seed and cycles through it.
For a panel size that is not divisible by six, pattern counts differ by at most
one. Each physical serving receives a study-wide unique three-digit code.

The response is correct when the selected code belongs to the product that
appears once. Under random forced choice, the success probability is one third.
For `k` correct responses from `n`, the reported value is the inclusive upper
tail:

```text
P(X >= k) = sum from i=k to n of C(n,i) (1/3)^i (2/3)^(n-i)
```

The implementation is tested against closed-form edge cases. The binomial mass
and cumulative formulas follow the
[NIST binomial distribution reference](https://itl.nist.gov/div898/handbook/eda/section3/eda366i.htm).

[ISO 4120:2021](https://www.iso.org/standard/76666.html) defines the professional
triangle-test procedure and notes important applicability limits, including
strong carryover or lingering flavors. SipShuffle is not a replacement for that
standard and does not reproduce its paid text.

## Ranked-sample studies

Every panelist receives every sample once. SipShuffle constructs a Williams
design, randomizes the treatment labels and row order from the seed, then cycles
through the rows.

- An even number of samples produces one Latin square with `n` rows.
- An odd number produces two Latin squares with `2n` rows.
- A complete block places every sample equally often in every position and
  precedes every other sample equally often.
- A partial final block is useful operationally but is not guaranteed to retain
  full balance; `receipt.json` reports complete blocks and the remainder.

The construction mirrors the public source of the CRAN
[`crossdes::williams`](https://raw.githubusercontent.com/cran/crossdes/master/R/williams.R)
implementation. The package documentation describes the resulting design as a
generalized Latin square balanced for first-order carryover effects:
[`crossdes` manual](https://cran.r-project.org/web/packages/crossdes/crossdes.pdf).

Results are descriptive: average rank, rank total, first-place votes, and average
rank split by original serving position. Close scores should be reviewed with
the position breakdown. SipShuffle does not run a significance test for ranked
data in v0.1.0.

## Reproducibility and blinding

The seed drives a deterministic pseudo-random generator. It exists for
reproducibility, not cryptographic secrecy. Blind codes are identifiers, not
passwords. Keep `host/plan.json`, `host/pour-sheet.csv`, and `host-key.html`
private until collection is complete.

Rebuilding the same JSON with the same version and seed produces identical
artifacts. Changing any of those means the response template and host plan must
be regenerated together.

## Claims SipShuffle does not make

- It does not calculate the required panel size or test power.
- A result above 0.05 does not prove products are equivalent.
- A result below 0.05 does not state effect size or practical importance.
- Synthetic example responses are workflow fixtures, not sensory evidence.
- Generated materials do not establish legal, laboratory, ISO, or ASTM
  compliance.
