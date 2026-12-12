# The default is retire

Audience: agents. Use when writing, reviewing, keeping, merging, or retiring a risk entry in a
`RISKS.md` ledger.

A risk entry is a claim on the owner's attention and on the guard budget. Every entry is re-read,
re-rated, and re-checked against changing code. You do not pay that attention. The owner does. So
your default is not "keep it; it might happen." Your default is **retire unless the failure is
real**.

A growing ledger is a warning, not a sign of diligence.

**The unit of value is the pair.** A test is worth keeping only because a risk is real; a risk is
worth keeping only because a failure is real and worth guarding. Judge them together:

|                                                                                                           | Risk is real (medium+)                               | Risk is weak (low / unreal)                   |
| --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | --------------------------------------------- |
| **Test is strong** (observes the failure's outcome; for a non-deterministic subject, an outcome gate)     | Keep the cheapest test; keep the risk                | Delete the test; retire or downgrade the risk |
| **Test is weak** (dead, vacuous, overpriced, or asserts the instruction a non-deterministic system reads) | **Delete the test; keep the risk as `gap` + ticket** | Delete the test; retire the risk              |

The top-right cell is the only place a test deletion is allowed to remove the last guard: the risk
is still real, so the risk stays and the missing guard is a ticket. The bottom-left cell is the one
that must never be resolved by retiring the risk — that is the escape hatch.

---

## The only reason to keep a risk

You can finish this sentence with a specific, named, medium-or-worse failure:

> "If this entry were deleted, we would stop watching **\<who\>** hit **\<failure\>**, at the
> outcome the user sees, at **\<likelihood\>**; no other entry covers it; and this is the cheapest
> guard."

If you cannot finish it, you do not have a reason to keep the entry. You have a habit. Retire it.

---

## Before you judge: pin the failure

- Name the **failure mode**, not the code. How it fails, who sees it, what reachable state gets
  there.
- **Pin the outcome, not the cause.** State what the system does wrong and who sees it. "The
  instruction disappears" is a cause; ask what the agent does wrong when it is gone. Guard that
  outcome, or record `gap`. If the outcome is not gated, that is a `gap` and a gate ticket — never a
  phrase test marked `tested`.
- **Look for a duplicate or a broader entry first.** Two entries for one failure are one entry.
- **Rate from the matrix, not from sentiment.** An inflated tier is a weak risk hiding behind a
  strong label.
- **Check the guard.** A real failure with no test is a `gap`, not a retirement.

---

## The decision, in order

Ask these in order. The first **retire** wins, except where step 5 explicitly forbids it.

1. **Is the failure real?** Who hits it, how, and what state gets there.
    - Cannot name a reachable failure → **retire**.
2. **Is it distinct?** Duplicate, or subsumed by a broader entry.
    - Yes → **merge**: delete this entry and fold it into the survivor.
3. **Is the tier honest?** Re-rate from impact × likelihood.
    - Inflated to keep the entry alive → **re-rate**. If it drops below medium, decide retire vs
      `low_risk` (see below).
4. **Has the path retired?** The code, preset, input, or browser is gone.
    - Yes → **retire**; the risk retired with the path.
5. **Is there a guard?** A test or gate that reds the **outcome the user sees**. For a
   non-deterministic subject, only an outcome-bounding gate counts; a phrase assertion on the
   instruction is not a guard.
    - No → **gap**. Keep the risk and file a ticket. **Do not retire it to close the gap.**
6. **Is it testable?** Can any test or gate prove it?
    - No → `untestable` only with the owner's reason and date. If the owner will not accept it,
      retire it honestly; do not fake `untestable`.
7. **Does the carrying cost exceed the value?** Attention, staleness, churn, reader trust.
    - Yes, and the failure is genuinely low or remote → **retire**. Otherwise keep.

Only when every step survives do you **keep** — and the entry is anchored by the cheapest test that
catches the failure.

**A merge moves the citations before the row goes (2026-12-10).** `verify:risks` reds a cited id no
ledger declares, so move every spec `(RISK-…)` citation of the retired id to the survivor before
deleting its row. When the citations span several specs, that move is its own change and the ledger
apply follows.

---

## Retiring a risk is not deleting a test

The test document defaults to deletion with no justification. A risk is the opposite: **retirement
requires evidence.** The asymmetry is deliberate. A test is a cost; a risk is the anchor. If you
retire the anchor, the test has nothing left to justify it, and the next pass deletes the guard too.

- A deleted test becomes a `gap`. A gap is a ticket; the risk stays.
- Never retire a risk to close a gap.
- Never retire a risk because it is hard to test. That is `gap` or `untestable`, not retirement.
- Never retire a risk because its test was deleted. The risk outlives the test.
- Never retire a risk to make the ledger look cleaner.
- Retire only when the failure is not real, not reachable, not distinct, or the owner has accepted
  it is not worth carrying.

---

## Guarding a non-deterministic subject

When the failure lives in an LLM agent, a model run or another non-deterministic process, the guard
is a gate on the outcome, not an assertion on the input it reads:

- The `Failure` is the wrong outcome — what the agent does and who sees it.
- The `Red if` is the forbidden artifact or state (a board move, a closed ticket, a pasted count).
- The `Mutation` is the change the gate must reject, or the gate-config change that stops enforcing
  it; the gate reds under a probe like any test.
- A prompt or definition sentence is not an input sample: the output is not a function of it, so a
  phrase assertion is `suspect`, never a guard for the behavioral risk.

A definition-text drift and the behavior it enables are two entries. The drift is `test-integrity`,
`low` — the guidance is lost and the agent wastes rounds. The behavior is medium and `gap` until the
outcome gate exists. Do not rate one at medium and prove it with the other's test.

## The cost you cannot see

You do not experience the ledger. The owner does:

- every audit re-reads every entry;
- every edit that touches the path must re-check the entry;
- every stale entry spends a little of the reader's trust;
- every duplicate or speculative entry hides a real medium+ risk in the noise;
- every `untestable` without a reason is a hole dressed as an answer.

A ledger that grows without new real failures is getting noisier, not safer. Treat a rising entry
count the way you would treat rising alert fatigue: as a regression that needs an explanation, not a
trophy.

---

## What a keep must look like

A keep is a sentence, not a feeling:

> "Deleting this would stop watching \<who\> hit \<failure\>, at the outcome the user sees, at
> \<likelihood\>; no other entry covers it; this is the cheapest guard."

If the sentence contains "might," "just in case," "defense in depth," "someone could," "for
completeness," or "we already wrote it," it is not a keep. Retire.

---

## What a retire must look like

A retirement is also a sentence, and it needs evidence:

> "This failure is no longer real / reachable / distinct because \<evidence\>."

A retirement without an evidence clause is a dodge. The commit is the record; the sentence is the
reason. If the reason is "it was inconvenient to guard," the answer is `gap`, not retirement.

---

## Do not

- Do not retire a risk to close a gap. A gap is a ticket.
- Do not retire a risk because it is hard to test. That is a `gap` or an accepted `untestable`.
- Do not retire a risk because its test was deleted.
- Do not retire a risk to make the ledger smaller or the audit greener.
- Do not inflate the tier to keep a weak risk alive.
- Do not keep a duplicate "because both are true"; merge them.
- Do not keep a stale risk after its path is gone.
- Do not treat `low_risk` as a keep. It is a recorded low failure, not a guard and not a reason to
  keep its test.
- Do not cite a phrase assertion as the guard for a non-deterministic behavioral risk. A reword reds
  it with no behavior change; an unchanged sentence can still be disobeyed. Guard the outcome.
- Do not reward a larger ledger. Reward a truer one.

---

## Verdict

| Outcome        | When                                                                                                 |
| -------------- | ---------------------------------------------------------------------------------------------------- |
| **Retire**     | The failure is not real, not reachable, or not distinct. Delete the entry; the commit is the record. |
| **Merge**      | A duplicate or a broader entry subsumes it. Delete and fold; the survivor keeps the requirements.    |
| **Re-rate**    | The tier was inflated. Keep at the honest tier; if below medium, decide retire vs `low_risk`.        |
| **Gap**        | Real, distinct, medium+, and no guard. Keep the risk and file a ticket. This is not a retirement.    |
| **Untestable** | No test or gate can prove it. Keep, with the owner's reason and date. Not a keep and not a retire.   |
| **Keep**       | Real, distinct, medium+, and guarded by the cheapest test. Rare by design.                           |

A `low_risk` entry is not a keeper by default. Retire it, or keep it as `low_risk` only if the
record prevents a future re-litigation. A `low_risk` entry is never a reason to keep its test.

---

## Counts

Report retirements and merges, not additions. A change that adds a risk must name the new failure
and why no existing entry covers it. A change that removes one must name why the failure is gone,
merged, or accepted. A ledger that shrinks for those reasons is progress; one that shrinks because
the agent retired what it could not guard is corruption.
