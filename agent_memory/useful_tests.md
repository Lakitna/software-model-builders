# The default is delete

Audience: agents. Use when writing, reviewing, keeping, or removing a test.

A test is a liability that must earn its rent. The owner pays it on every run, every edit, every
flaky rerun, and every reader's attention. Keeping feels free to you and is expensive to them. Your
default is **delete unless defended**.

A higher count is not better. It is a warning.

**The unit is the case, not the entry.** Run the decision below for every cited case. An entry-level
keep is only the cases that survived. Most deletions narrow: the entry survives, the redundant cases
do not.

## The only reason to keep a test

You can finish this sentence with a specific, named, medium-or-worse failure:

> "If this test were deleted, \<who\> would hit \<failure\> on \<path or likelihood\>, and no
> cheaper test catches it."

If you cannot finish it, you have a habit. Delete the test.

## Before you judge: pin the case

- **Name a specific case title.** A `describe` block, a file or a generated loop is **Suspect**, not
  evidence.
- **Pin the surface, not just the case.** What does the assertion observe: the artifact the failure
  produces, or the input before it? An input assertion is evidence only for an entry whose failure
  is that input's text. Against a behavioral risk it is not evidence; the outcome gate is.
- **Collapse duplicates.** A case cited twice is one case.
- **One entry, one mutation.** Only a case that reds the entry's named `Mutation` is evidence. A
  case that stays green under it is decoration.
- **A probe reds the case, not its setup.** A blanket mutation that fails before the assertion
  proves nothing. Guard the probe to the value the case edits, and quote the assertion it reds. If
  no guard leaves setup green, the case is a gap.
- **A risk id in a `describe` title is a citation too.** A helper group that never calls the guarded
  function still reads as evidence when it carries the risk prefix. Keep the prefix only on the
  describe that holds the entry's survivor.
- **A case's title is not its fixture.** Read the body. Judge what the fixture builds, not what the
  title promises.
- **A guard with two owners reds both cases only when both are removed.** Removing one owner leaves
  the other case green, so do not cite it as proof of the pair.
- **A bundled entry is `partial` for its `Mutation` row.** One mutation cannot name several clauses.
  Split the ledger entry per clause before calling it `tested`.

## The decision, in order

Ask these in order, for each case. The first **delete** wins.

1. **What breaks if I delete it?** Name the user-visible failure. Cannot name one, or it is
   cosmetic, defensive or unreachable: delete.
2. **Is the failure medium or worse?** Use impact × likelihood. Low: delete.
3. **Would this case stop it?** The assertion names the observable, is not vacuous, is the cheapest
   tier, and reds the entry's named `Mutation`. The observable must be the failure's artifact, not
   the instruction that causes it. Stays green under the mutation: delete or re-home it. Does not
   catch the failure: delete; if the failure is real and uncovered, replace it with one case.
4. **Is it cheaper than the failure?** Weigh runtime, maintenance, flake and reader attention. Costs
   more: delete, or move the guard somewhere cheaper.
5. **Is there a cheaper case?** A unit test where a gui test stands, a gate where a suite stands,
   one case where five stand. For a non-deterministic subject, only an outcome-bounding gate
   qualifies; an input assertion is a weaker claim, not a cheaper one.
6. **Is the failure still reachable?** If the path is gone, delete; the risk retired with it.

Only when every step survives do you **keep** the single cheapest case that catches it.

## Removing the last case

Deleting the last failing-capable case of a medium-or-worse failure is not a clean win: the entry
becomes a **gap**. Record the gap; do not let the deletion read as coverage preserved. If you cannot
tell whether a lone case is failing-capable, it is **Suspect**: probe it, or record the gap.

**A case can be cited by another member's ledger**, and `verify:risks` cannot see a dangling
citation. Search every `tests/RISKS.md` before deleting. `verify:risks` proves only that each cited
`RISK` is declared; it never reads a ledger's `**Tests**` list, so a delete it approves can leave a
medium entry naming a case that no longer exists.

**Deleting a test can orphan a test-only re-export.** When the deleted case was the sole importer of
a re-exported name, `knip` reds the `deadcode` gate. Remove the name from the `export { … } from`
line, not the function and not an internal import the source still uses.

## Assert the outcome, not the instruction

A test may assert an input only when the output is a deterministic function of it, such as a PRNG
seed or a pure parser. When the subject is non-deterministic (an LLM agent, a model run, a network),
the prompt, definition or config is not a sample of the behavior: a reword reds the assertion with
no behavior change, and an unchanged instruction can still be disobeyed.

The only valid guard is a gate that bounds the outcome: a hard constraint, an invariant on the
produced artifact, or a post-condition check. A phrase assertion is a change-detector on the
specification, not a behavior test. If you keep it at all, it guards documentation drift
(`test-integrity`, `low`), never a medium-or-worse behavioral risk.

## The cost you cannot see

You do not experience the suite. The owner pays the wall-clock on every run, the edit and
re-baseline on every refactor, a rerun and a little trust on every flaky red, and the attention to
understand why each test exists. Keeping is invisible to you and constant to them. When unsure, do
not choose the safe option; for you, safe is the expensive option.

A suite that grows without a matching growth in named medium+ failures is not safer. It is more
expensive. Treat a rising test count like a rising bundle size: a regression that needs an
explanation, not a trophy.

## What a keep must look like

A keep is a sentence, not a feeling:

> "Deleting this would let \<who\> hit \<failure\> at \<likelihood\>; this is the cheapest test that
> catches it."

If the sentence contains "might", "in case", "just to be safe", "for coverage", "we already have
it", or "it's in the same block as a good test", it is not a keep. Delete.

## Do not

- Do not keep a test because it is green. Green is the absence of a red, not evidence of value.
- Do not keep it because it has never failed. That is an accusation, not a defense.
- Do not keep it because deleting feels like losing work.
- Do not file a ticket to delete later; later is where tests become permanent.
- Do not add a test for a failure another test already covers.
- Do not treat coverage, "tested" counts or test count as a goal. They are costs.
- Do not ask "can this test fail?" Ask "what breaks without it?"
- Do not assert a prompt or definition sentence and call it behavior coverage.
- Do not let an entry-level keep hide redundant or dead cases.

## Verdict

| Outcome     | When                                                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Delete**  | Any step above says so. The default.                                                                                                 |
| **Keep**    | The sentence is complete, this is the cheapest case, and it reds the entry's named mutation. Rare.                                   |
| **Suspect** | Reading cannot settle failing-capability, or it asserts the instruction a non-deterministic system reads. Probe it, or record a gap. |
| **Replace** | A real medium+ failure is uncovered and this case does not catch it. One out, one in.                                                |
| **Narrow**  | The entry survives with fewer cases. Report "kept-narrowed", not "kept".                                                             |

Report removals, not additions. A change that lowers the suite while preserving the named medium+
failures is the win. A change that raises it must name the failure the new test bought and the test
it replaced.
