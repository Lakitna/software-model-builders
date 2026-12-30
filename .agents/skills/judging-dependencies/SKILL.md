---
name: judging-dependencies
description:
    'Use when adopting, keeping, comparing, removing or minimising a dependency. The default is do
    not add unless defended.'
---

# The default is don't add

A dependency is a liability bought with a benefit. The owner pays it on every install, every
upgrade, every advisory email, every licence obligation and every reader's attention. Adding feels
like progress to you and is a cost to them. Your default is **do not add unless defended**. A
growing dependency tree is a warning, not a sign of capability.

**The unit is the dependency edge.** Every direct package a manifest or the catalog adds is one
edge. Transitive weight is a risk signal on that edge, not a separate judgement: you do not review a
transitive package on its own, you weigh it on the edge that pulls it in. Adopt a dependency only
when the benefit is real, and then pick the least-risk option that fully meets the need.

## The only reason to add a dependency

You can finish this sentence:

> "If we do not install `<package>`, we would have to `<build/maintain what>` for `<who>`, and this
> is the least-risk tool that fully meets the need."

If you cannot finish it, you have a habit, not a reason. If it contains "might be useful", "just in
case", "everyone uses it", "it's only small", or "it saves a few lines", it is not a reason.

## Before you judge: name the need

- **Name the required capability, not the package a ticket suggested.** The ticket's suggested
  package is a candidate, not the requirement.
- **Check what already exists first:** the standard library and platform, existing repo/workspace
  code, and the existing catalog (`pnpm-workspace.yaml`).
- **Never rely on an undeclared transitive (phantom dependency).** If code imports a package, that
  package must be a declared direct dependency: declare the narrow package or use one the repo
  already has.
- **Adoption check.** Every package imported by workspace source or config is a declared direct
  dependency of that member or a workspace package (no phantom transitive). A missing declaration is
  a finding with the import path and manifest line as evidence, and adding a new package stays
  owner-level.
- **Record the rejected candidates**, each with a one-line reason.
- **Stamp the as-of date** of any registry or advisory data you used.

## Risk and value

Weigh these signals on the edge, not on the package's reputation.

**Risk signals:** transitive count and depth (exclusive vs shared); post-install/install scripts;
licence and its obligations; open advisories and whether the affected path ships; maintenance health
(last release, deprecated or archived, single maintainer); release-age maturity (the catalog waits
for a version to mature; see the product's catalog and release-age rules named in
`agent_memory/index.md`); provenance/signature; package size and native code; shipped in `dist/`
versus build-time/dev-only; breadth of use.

**Value signals:** share of the ticket goal; code and maintenance removed; number of call sites;
difficulty of doing without; viable alternatives.

**Correlation:** low value (convenience, one call site, a few lines to write) demands near-zero
risk; high value (a core capability, a large subsystem avoided) tolerates more risk when no lighter
safe alternative exists.

**What value never buys:** unmet licence obligations, a known exploitable advisory on a shipped
path, or the locked app licence.

## Compare candidates on risk

Prefer, in order: fewer transitives; no install script; a compatible licence; active maintenance;
fewer advisories; a smaller footprint. On a near tie, prefer what the repo/catalog already has, then
the better licence and maintenance posture. Name the rejected candidate and the one-line reason.
Prefer the package with fewer transitives (for example `chalk` → `ansi-colors` when the lighter one
does the job).

## The decision, in order

Ask these in order. The first step that settles the edge wins.

1. **Necessity first.** No dependency for what the standard library, platform, existing repo code or
   an existing catalog entry already does. Remove a dependency when it no longer earns its place.
   Prefer trimming or removing over adding.
2. **Smallest sufficient tool.** Fewest transitives; a narrow single-purpose package over a wrapper
   or meta-package.
3. **Risk justified by value.** Use the risk and value signals above.
4. **Candidate comparison.** Compare the realistic candidates on risk and name why the rest lose.
5. **Change path.** The auditor files `to-analyze` tickets and never edits manifests, the catalog,
   the lockfile or code. An add, remove or boundary change is owner-level.
6. **Reduction sweep.** Look for unused dependencies; duplicate or overlapping capabilities; a
   dependency heavy relative to its value (only with a named lighter alternative); record each
   accepted duplicate (see `Accept`). A risk or weight acceptance is owner-level and parks in
   `questions`.
    - **Retirement check.** A direct dependency is a finding when it is unused (dead-code gate
      output or no import/call site), deprecated/archived upstream, or duplicates another
      dependency's capability. Evidence is the package name, call sites or dead-code result, and
      registry deprecation/archive data with the as-of date.
    - **Transitive minimisation check.** A direct edge is a finding only when it is unused or heavy
      relative to its value and a named lighter alternative (package or standard library/platform)
      does the job with fewer transitives. Evidence is the transitive count/depth and the named
      lighter alternative, with a one-line reason the heavier edge loses. Never minimise by pinning
      an older or vulnerable version or by `minimumReleaseAgeExclude`.
7. **No silent clean.** A clean sweep writes nothing. Every finding ends as a ticket, a recorded
   accepted duplicate in the product's durable dependency record, or a named gap.

## Verdict

| Outcome                | When                                                                                                                                                                                                                                                        |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Approve**            | The dependency earns its place; sign-off given.                                                                                                                                                                                                             |
| **Reject-recoverable** | The need is met without a new package (standard library/platform, existing repo/workspace code, existing catalog entry, version/range fix, dev-vs-runtime placement, satisfiable notice, dropping a duplicate, or a few lines in-repo); stays `to-analyze`. |
| **Owner**              | A different or new package choice, a risk or weight acceptance, or a policy trade-off; append `## Options for owner` and park in `questions`.                                                                                                               |
| **Remove**             | The dependency no longer earns its place.                                                                                                                                                                                                                   |
| **Accept**             | Only an accepted duplicate where the version ranges genuinely conflict (no override is possible without changing a manifest); recorded in the product's durable dependency record with reason and audit date.                                               |
| **Gap**                | Registry or advisory data unavailable: no sign-off; retry; never a clean pass.                                                                                                                                                                              |

## Do not

- Do not add a dependency for a convenience or a few lines of code.
- Do not rely on a phantom transitive.
- Do not minimise risk by pinning an older or vulnerable version or by `minimumReleaseAgeExclude`.
- Do not accept an unverified licence or an exploitable advisory on a shipped path.
- Do not record a risk or weight acceptance yourself: it is always owner-level, parked in
  `questions`, and recorded only with the owner's decision and acceptance date.
- Do not write a date stamp or a memory entry on a clean run.
- Do not put status, open tickets or a defect log in memory.

## Counts

Report removals and approved additions, not a growing tree. A larger dependency set must name what
each addition bought and the alternative it beat.

Related topics: the product memory topics named in `agent_memory/index.md` — licence obligations and
waivers; the durable dependency record; the catalog and release-age rules.
