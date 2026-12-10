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
- **Collapse duplicates first.** A case cited twice is one case.
- **One entry, one mutation.** The entry's named `Mutation` is the claim. Only a case that reds that
  mutation is evidence for that entry; a case that stays green under it is decoration.
- **A probe reds the case, not its setup.** A blanket mutation that fails before the assertion
  proves nothing: closing the shift-left-right picker on every toolbar sync reds
  `choosePickerFill`'s Gradient-tab click (`packages/e2e-support/src/picker.ts`), not the case's
  `toBeVisible()`. Guard the probe to the value the case edits — `picker.close()` behind
  `curve.gradientAngle === 90` for the angle shift — and quote the assertion it reds; if no guard
  leaves setup green, the case is a gap.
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
   named `Mutation`**.
    - It stays green under the mutation → it is not evidence for this entry. **Delete** it, or
      re-home it under the risk it actually guards.
    - It does not catch the named failure at all → **delete**. If the failure is real and uncovered,
      **replace** it with one case; net zero.
4. **Is it cheaper than the failure?** Weigh runtime, maintenance, flake, and reader attention
   against the expected loss.
    - The test costs more than the failure it prevents → **delete**; accept the risk, or move the
      guard somewhere cheaper.
5. **Is there a cheaper case that catches the same failure?** A unit test where a gui test stands, a
   gate where a suite stands, one case where five stand.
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

---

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
- Do not let an entry-level "keep" hide a block of redundant or dead cases. Judge the cases.
- Do not reward diligence. Reward quality: fewer tests, same named failures caught.

---

## Verdict

| Outcome     | When                                                                                                                                                             |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Delete**  | Any step above says so. This is the default. No justification is required to remove.                                                                             |
| **Keep**    | The sentence is complete, this is the cheapest case, and it reds the entry's named mutation. Rare by design.                                                     |
| **Suspect** | Reading cannot settle failing-capability (describe-block citation, unknown mutation, tolerance-dependent baseline). Not a keep: probe it, or record it as a gap. |
| **Replace** | A real medium+ failure is uncovered and this case does not catch it. One out, one in. Net ≤ 0.                                                                   |
| **Narrow**  | The entry survives with fewer cases. Delete the redundant and dead ones; report "kept-narrowed", not "kept".                                                     |

Report removals, not additions. A change that lowers the suite while preserving the named medium+
failures is the win. A change that raises it must name the failure the new test bought and the test
it replaced.
