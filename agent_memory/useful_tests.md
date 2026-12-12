# The default is delete

Audience: agents. Use when writing, reviewing, keeping, or removing a test.

A test is a liability that must earn its rent. The rent is paid by the owner — on every run, every
edit, every flaky rerun, every reader's attention. You do not pay it. That asymmetry is the whole
problem: keeping feels free to you and is expensive to them. So your default is not "keep unless
broken." Your default is **delete unless defended**.

A higher count is not better. It is a warning.

**The unit is the case, not the entry.** Run the decision below for every cited case. An entry-level
"keep" is only the set of cases that survived; an entry that still carries five cases for one
mutation is not done. Most deletions are _narrowing_: the entry survives, the redundant cases do
not.

---

## The only reason to keep a test

You can finish this sentence with a specific, named, medium-or-worse failure:

> "If this test were deleted, **\<who\>** would hit **\<failure\>** on **\<path or likelihood\>**,
> and no cheaper test catches it."

If you cannot finish it, you do not have a reason to keep the test. You have a habit. Delete it.

---

## Before you judge: pin the case

- A bullet must name a **specific case title**. If it names a `describe` block, a file, or a
  generated loop, you cannot verify it: it is **Suspect**, not evidence. Pin it to the case or
  delete it.
- **Pin the surface, not just the case.** What does the assertion observe — the artifact the failure
  produces, or the input before it? An input assertion is evidence only for an entry whose failure
  _is_ that input's text. Against a behavioral risk it is not evidence; the outcome gate is.
- **Collapse duplicates first.** A case cited twice is one case.
- **One entry, one mutation.** The entry's named `Mutation` is the claim. Only a case that reds that
  mutation is evidence for that entry; a case that stays green under it is decoration.
- **A probe reds the case, not its setup.** A blanket mutation that fails before the assertion
  proves nothing: closing the shift-left-right picker on every toolbar sync reds
  `choosePickerFill`'s Gradient-tab click (`packages/e2e-support/src/picker.ts`), not the case's
  `toBeVisible()`. Guard the probe to the value the case edits — `picker.close()` behind
  `curve.gradientAngle === 90` for the angle shift — and quote the assertion it reds; if no guard
  leaves setup green, the case is a gap.
- **A risk id in a `describe` title is a citation too.** A helper group that never calls the guarded
  function still reads as evidence when it carries the risk prefix; retitle it to the helper's own
  name (`packages/svg/tests/unit/text.test.ts` — the `round2`/`fontSpec` groups were retitled off
  `RISK-pkg-svg-02` on 2026-12-11 and then deleted as decoration the same day) and keep the prefix
  only on the describe that holds the entry's survivor.
- **A case's title is not its fixture.** Read the body before accepting a title as proof: a CLI case
  titled "when no summary row names its exit" wrote no `verify.log` at all (observed in
  `tools/gate/tests/unit/check-result.test.ts`, 2026-12-10), so it proved the no-log branch and left
  the row-absent branch to the case beside it. Judge what the fixture builds, not what the title
  promises.
- **The typing/dialog guard has two owners; red both cases only with both removed.** `bindShortcuts`
  in `packages/ui/src/builder-app.ts` returns early for `isTyping` and
  `shortcutOptions.isModalOpen`, and `isTypingTarget` in `packages/ui/src/keymap.ts` guards again on
  purpose. Removing only the shell's guard reds `does nothing while typing in a field` (the undo
  rerenders the toolbar, dropping focus) but leaves `does nothing while an export dialog is open`
  green, because the dialog autofocuses `#png-filename` and the keymap guard still declines the key.
- **A bundled entry is `partial` for its `Mutation` row, not its cases (2026-12-11).** Every cited
  case of `RISK-pkg-builder-02` reds its own clause mutation in
  `packages/builder/tests/unit/guards.test.ts` — widening `COLOR_PATTERN` reds `#abc`, dropping
  `A-F` reds `#AABBCC`, `typeof value === 'number'` reds `NaN`, dropping the two `length` checks
  reds the one-/nine-stop assertions, dropping `.every` reds `not-a-colour`, dropping the
  `Array.isArray` or `typeof value === 'string'` short-circuit throws on `null`,
  `value.trim() !== ''` → `value !== ''` reds `' '`, and accepting `null` in `isOptionalString` reds
  `null`. The entry cannot be `tested` because one mutation cannot name nine boundaries; split the
  ledger entry per boundary — a case-level re-probe finds nothing green.
- **`RISK-pkg-builder-03`'s four clauses each red their own mutation (2026-12-11).** Probed against
  `packages/builder/src/shape-fields.ts` at `isMalformed` and `shapeFillOverrides`, with the cases
  in `packages/builder/tests/unit/shape-fields.test.ts`: removing the `patternScale` type check reds
  `rejects the whole shape when one present field is malformed` at `{ patternScale: '2' }`; dropping
  the `clampPatternScale` call reds `clamps the hatch density to the styled bounds` at `9` and
  `0.1`; dropping the `gradientAngle !== DEFAULT_GRADIENT_ANGLE` guard reds
  `elides the default diagonal` with a stored `135`; moving the `gradientAngle` block outside the
  `gradientColors` block reds `writes a direction only when stops exist` at `{ gradientAngle: 90 }`.
  No cited case stayed green. The four cases are proven, but the entry stays `partial`:
  `packages/builder/tests/RISKS.md` bundles all four clauses in one `Failure`/`Red if`, so the
  coverage reviewer must split it into one entry per clause before it can be `tested`.
- **`RISK-pkg-eslintcfg-02` is proven by its severity loop alone (2026-12-11).**
  `every rule resolved for a package source file is off or error` reds the entry's
  `'@typescript-eslint/max-params'` `error` → `warn` mutation in
  `packages/eslint-config/tests/unit/config-contract.test.ts`. The deleted sibling
  `keeps the documented off-list off in a package source file` asserted `no-magic-numbers`,
  `sort-keys`, `one-var`, `no-ternary` and `max-statements` resolved to `0`; none is the mutated
  rule, so it stayed green, and the failure it guarded (a documented `off` rule re-enabled) is loud
  and low. Its `describe` hosted no other case.
- **The theme stored-choice boot case was decoration for `RISK-pkg-theme-01`, but its mirror was the
  only guard, kept as its own case (2026-12-11).** Its fixture left storage enabled, so removing the
  `try`/`catch` around `localStorage.getItem` in `initTheme` left both assertions of
  `applies a stored choice, whichever way it goes` (`packages/theme/tests/unit/theme.test.ts`)
  green, so that case was not evidence for `RISK-pkg-theme-01` and its dark-over-light direction was
  deleted. Its second assertion — `stored: 'light'` over `systemDark: true` painting `light` — was
  the only guard for the mirror (a light-clause mutation, `stored === 'dark' || isSystemDark`),
  which `RISK-43`'s gui case `tests/site/site.spec.ts` "the theme choice carries across every
  builder" does not exercise: it boots light, so it proves stored-dark-over-light only. That mirror
  assertion was kept as `applies a stored light choice over a dark system preference`, for the
  coverage reviewer to cite.
- **The two extra `hashNumbers` cases were dominated, and no caller passes an empty seed
  (2026-12-12).** `packages/svg/tests/unit/hash.test.ts` dropped
  `hashes the empty seed to the FNV offset basis` and `stays an unsigned 32-bit integer`: an
  offset-basis or `FNV_PRIME` edit reds the cited `pins the seeded values both builders draw with`
  (`hashNumbers([0])` replays `122_001_577` under `FNV_PRIME` `16_777_621`, against the pinned
  `84_696_351`), while a dropped `>>> 0` or a dropped `Math.round` reds only the `RISK-pkg-svg-17`
  case (`hashNumbers([-4, 12.6, 99])` becomes `-663_366_861` and `7_884_994`); every integral pin
  stays green under both, which is why the range loop added no guard the fractional pin lacks. The
  five shipped `hashNumbers` call sites all pass four or more seeds, so the offset basis is guarded
  through `[0]`, and `RISK-pkg-svg-01`'s truncation clause is red by that `-17` case, not by
  anything its own `**Tests**` list cites.

---

## The decision, in order

Ask these in order, **for each case**. The first **delete** wins. Do not skip ahead to "but it
passes."

1. **What breaks if I delete it?** Name the user-visible failure.
    - Cannot name one → **delete**.
    - The failure is cosmetic, defensive, or unreachable → **delete**.
2. **Is the failure medium or worse?** Use impact × likelihood, not your comfort.
    - low → **delete**. A low risk is not a reason to fund a test.
3. **Would this case actually stop it?** Check failing-capable: the assertion names the observable,
   it is not vacuous, it is the cheapest tier that sees the failure — **and it reds the entry's
   named `Mutation`**. The observable must be the failure's artifact, not the instruction that
   causes it: a case that reds a textual mutation while the behavior is untouched is not evidence
   for a behavioral risk.
    - It stays green under the mutation → it is not evidence for this entry. **Delete** it, or
      re-home it under the risk it actually guards.
    - It does not catch the named failure at all → **delete**. If the failure is real and uncovered,
      **replace** it with one case; net zero.
4. **Is it cheaper than the failure?** Weigh runtime, maintenance, flake, and reader attention
   against the expected loss.
    - The test costs more than the failure it prevents → **delete**; accept the risk, or move the
      guard somewhere cheaper.
5. **Is there a cheaper case that catches the same failure?** A unit test where a gui test stands, a
   gate where a suite stands, one case where five stand. For a non-deterministic subject, only an
   outcome-bounding gate qualifies; an input assertion is a different, weaker claim, not a cheaper
   one.
    - Yes → **delete this one**; the cheaper case is the keeper. Narrow, merge, or fold.
6. **Is the failure still reachable?** Has the code path, preset, input, or browser gone?
    - No → **delete**; the risk retired with the path.

Only when every step survives do you **keep** — and you keep the single cheapest case that catches
it.

---

## Removing the last case

Deleting the last failing-capable case of a medium-or-worse failure is **not a clean win**: the
entry becomes a **gap**. Record the gap; do not let the deletion read as "coverage preserved." If
you cannot tell whether a lone case is failing-capable, it is **Suspect**, not a keeper — probe it,
or record the gap.

**A case can be cited by another member's ledger, and `verify:risks` cannot see a dangling
citation.** Before deleting a case, search every `tests/RISKS.md`, not only its own package's: one
case can be cited by two entries (`RISK-pkg-styles-02` and `RISK-app-pyr-54` both cited the pyramid
`validate.test.ts` case "reports no issues for the current palettes" when the deletion began;
`RISK-pkg-styles-02` has since pruned its citation, and `RISK-app-pyr-54` kept it). `verify:risks`
proves only that each `RISK-*` a test cites is declared; it never reads a ledger's `**Tests**` list,
so a delete it approves can leave a medium entry naming a case that no longer exists.

**Deleting a test can orphan a test-only re-export.** When the deleted case was the sole importer of
a re-exported name, `knip` reports that name as an unused export and reds the `deadcode` gate.
Remove the name from the `export { … } from` line — not the function, and not an internal import the
source still uses: `packages/ui/src/color-picker/fills-panel.ts:26` dropped `firstFillTab` from
`export { firstFillTab, hatchChipFor } from './fill-kind'` when `fill-tab.test.ts` went, while the
import at `:20` and the `applyFillTab(firstFillTab(fills))` call at `:380` stayed.

---

## Assert the outcome, not the instruction

A test may assert an input only when the output is a deterministic function of it — a PRNG seed, a
pure parser (`agent_memory/tests.md`: "A PRNG or wave-constant edit is pinned by a sample, not by
determinism"). When the subject is non-deterministic — an LLM agent, a model run, a network — the
prompt, definition or config is **not** a sample of the behavior: a reword reds the assertion with
no behavior change, and an unchanged instruction can still be disobeyed.

The only valid guard is a gate that bounds the outcome: a hard constraint, an invariant on the
produced artifact, or a post-condition check. A phrase assertion is a **change-detector on the
specification**, not a behavior test. If you keep it at all, it guards documentation drift
(`test-integrity`, `low`), never a medium-or-worse behavioral risk.

## The cost you cannot see

You do not experience the suite. The owner does:

- every run pays the wall-clock, on every machine, forever;
- every refactor pays the edit and the re-baseline;
- every flaky red pays a rerun and a little trust;
- every reader pays the attention to understand why the test exists;
- every test that never fails is a permanent claim that it is worth this, audited only when someone
  looks.

Keeping is invisible to you and constant to them. So when you are unsure, do not choose the safe
option — for you, "safe" is the expensive option. Delete.

A suite that grows without a matching growth in named medium+ failures is not getting safer. It is
getting more expensive. Treat a rising test count the way you would treat a rising bundle size: as a
regression that needs an explanation, not a trophy.

---

## What a keep must look like

A keep is a sentence, not a feeling:

> "Deleting this would let \<who\> hit \<failure\> at \<likelihood\>; this is the cheapest test that
> catches it."

If the sentence contains "might," "in case," "just to be safe," "for coverage," "we already have
it," or "it's in the same block as a good test," it is not a keep. Delete.

---

## Do not

- Do not keep a test because it is green. Green is the absence of a red, not evidence of value.
- Do not keep it because it has never failed. That is an accusation, not a defense.
- Do not keep it because deleting feels like losing work. The work is already paid; the carrying
  cost is not.
- Do not file a ticket to delete later. Later is where tests become permanent. Delete now.
- Do not add a test to cover a failure another test already covers. Fix or remove one; the net count
  must not grow.
- Do not treat coverage, "tested" counts, or test count as a goal. They are costs.
- Do not ask "can this test fail?" Ask "what breaks without it?"
- Do not assert a prompt or definition sentence and call it behavior coverage. Guard the outcome, or
  record a gap.
- Do not let an entry-level "keep" hide a block of redundant or dead cases. Judge the cases.
- Do not reward diligence. Reward quality: fewer tests, same named failures caught.

---

## Verdict

| Outcome     | When                                                                                                                                                                                                                             |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Delete**  | Any step above says so. This is the default. No justification is required to remove.                                                                                                                                             |
| **Keep**    | The sentence is complete, this is the cheapest case, and it reds the entry's named mutation. Rare by design.                                                                                                                     |
| **Suspect** | Reading cannot settle failing-capability (describe-block citation, unknown mutation, tolerance-dependent baseline), or it asserts the instruction a non-deterministic system reads. Not a keep: probe it, or record it as a gap. |
| **Replace** | A real medium+ failure is uncovered and this case does not catch it. One out, one in. Net ≤ 0.                                                                                                                                   |
| **Narrow**  | The entry survives with fewer cases. Delete the redundant and dead ones; report "kept-narrowed", not "kept".                                                                                                                     |

Report removals, not additions. A change that lowers the suite while preserving the named medium+
failures is the win. A change that raises it must name the failure the new test bought and the test
it replaced.
