# Competitor scan

Research date: 2026-08-21.

This was a collision scan, not a claim that no comparable software can ever
exist. GitHub repository search, general web search, and primary-method sources
were checked before choosing the project.

## Ideas rejected because the core was already occupied

- Multi-recipe cooking timelines: CookingTimeline and Kochbahn already schedule
  several recipes and expose resource lanes.
- Font visual-regression tooling: Diffenator2 and related tools already compare
  font builds and rendered output.
- Duplex card imposition: Cardimpose and several printable-card tools already
  cover paired fronts/backs and calibration.
- Audio sample QA: current sample organizers and audio quality analyzers already
  cover duplicates, silence, clipping, and metadata.
- Tactile chart generation, indoor sunlight simulation, escape-room dependency
  graphs, manga text fitting, and set-list flow planning also had direct tools.

## Closest results for the selected idea

- [triangle_test_treatment_generator](https://github.com/Jeffreylwang94/triangle_test_treatment_generator)
  is a small treatment-sequence generator.
- [triangle-generator](https://github.com/picozephyr/triangle-generator) is
  another small generator discovered by GitHub search.
- [crossdes](https://cran.r-project.org/web/packages/crossdes/crossdes.pdf) is an
  R package for crossover-design construction, including Williams designs.
- Commercial sensory suites such as
  [Smart Sensory Solutions](https://www.smartsensorysolutions.com/solution/)
  target professional study management and analysis.
- Consumer apps found for wine focus on tasting sessions, labels, or score
  reveals rather than reproducible experiment packages.

## Gap SipShuffle targets

No checked project combined all of these in a lightweight open-source CLI:

1. deterministic triangle and Williams serving designs;
2. per-serving, non-leading-zero blind codes;
3. host/participant truth separation;
4. printable offline ballots plus a response template;
5. exact triangle-test tail probability and ranked-sample summaries;
6. a one-command demo and package-level acceptance check.

This differentiation may make the project easy to explain and share, but stars
and traffic are outcomes that cannot be guaranteed.
