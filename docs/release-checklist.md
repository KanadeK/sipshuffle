# Release checklist

## Local

- [ ] `npm ci` completes from `package-lock.json`.
- [ ] `npm run verify` prints both required `PASS` markers.
- [ ] `git diff --check` reports no whitespace errors.
- [ ] No secret-like values or real study data are tracked.
- [ ] `git shortlog -sne HEAD` lists only intended contributors.
- [ ] Version and changelog agree with the tag.

## GitHub

- [ ] Default branch is `main` and the repository is public.
- [ ] The default-branch CI run is green.
- [ ] The signed or annotated `v0.1.0` tag points at the verified commit.
- [ ] The release is public and contains `sipshuffle-0.1.0.tgz` plus
  `SHA256SUMS.txt`.
- [ ] Repository description, topics, license, and README render correctly.

Local success is not release completion. Record the public repository URL, CI
run URL, release URL, and release assets only after checking them online.
