# Ponens policies and LPS

*Kind: migration guide · Audience: authors of Ponens policies · Status: current (checked 2026-12-08)*

This guide is for authors of Ponens policies. The translator reads a policy,
a policy file or a trace that carries its policies, and writes a program of
Logical English for LPS (the Logic Production System), its *twin*. Each policy
becomes a causal law that records a breach, `the policy P is broken at step S`,
and each trace becomes a scenario. LPS2 runs the scenario cycle by cycle, shows
each breach on a timeline at the action where the policy failed, and explains
it from the law and the facts of the trace. **Misc ▸ Export to another system…
▸ Ponens** writes such a program back as a policy file for
`ponens trace check --policy-file`. The trace JSON itself is read by Ponens's
own code, not translated; see [What is not translated](#what-is-not-translated).

## Contents

- [At a glance](#at-a-glance)
- [A small example](#a-small-example)
- [Try it](#try-it)
- [How a policy maps to LPS](#how-a-policy-maps-to-lps)
- [Differences in meaning](#differences-in-meaning)
- [What is not translated](#what-is-not-translated)
- [Back to Ponens](#back-to-ponens)
- [How the translation was checked](#how-the-translation-was-checked)
- [The published twins](#the-published-twins)
- [See also](#see-also)

## At a glance

| | |
|---|---|
| Reads | A gallery policy (`gallery/policies/<id>.json`), a policy file (the list that `ponens trace check --policy-file` reads), or a trace with a `policies` list (**File ▸ Open…**) |
| Writes | A `.le` document in Logical English for LPS: one causal law for each policy, one scenario for each trace, and a ledger with one row for each policy. Back: one policy file (`policies.json`) |
| Needs | Logical English 2 (LE2) installed beside LPS2, as on the hosted service: the translator is LE2's. To turn a trace into a scenario, the `ponens` Python package on the server (`pip install ponens`); the hosted service does not have it |
| Checked against | `ponens trace check --json`, Ponens at commit `2f91978` (13 October 2026): command-line tool 1.22.0, policy language 0.2, trace format 1.15 |
| Result | 11,236 of 11,236 pass/fail verdicts the same: 212 of the gallery's 213 policies, each on 53 traces, with the same violating actions; the policies written back give the same 11,236 verdicts (5 December 2026) |
| Twins | `examples/migration/ponens/` in LPS2: the 13 packs, the 39 policies that belong to no pack (`ponens_defaults`, called *the default policies* below), and one miniature |
| Licence of the twins | Each folder keeps Ponens's MIT licence for the policies it was written from (`sources/LICENSE`); LPS2 is under the Apache License 2.0 |

The translator is in LE2's repository, `migration/ponens/`, open source under
the Apache License 2.0; developer detail is in its
[README](https://github.com/LogicalContractsOrg/LogicalEnglish2/blob/main/migration/ponens/README.md).
The words *twin*, *ledger* and *residue* are defined in
[the ideas you will meet](index.md#the-ideas-you-will-meet). In LPS2's other
documents a *trace* is the record of a run of an LPS program; here it is always
a Ponens trace.

## A small example

The example is `approval_before_deploy`, one of the default policies. These
are the lines of the gallery's file that the translator uses (the rest holds
`tags`, `examples` and `author`):

<!-- from: examples/migration/ponens/miniature/sources/policies/approval_before_deploy.json lines 2-9 -->
```json
  "id": "approval_before_deploy",
  "name": "Approval Before Deploy",
  "category": "workflow",
  "severity": "error",
  "description": "Deployment actions require explicit user approval.",
  "formula": "G(Deploy → P UserApproval)",
  "language_level": "pure_temporal",
  "rationale": "Automated deployments by AI agents should always have a human gate.",
```

Two traces of three actions were written for the example; both pass
`ponens trace validate`. In `deploy_without_approval` the agent runs the
tests, asks the user, and deploys with no approval recorded. These are its
actions:

<!-- from: examples/migration/ponens/miniature/sources/traces/deploy_without_approval.json lines 9-19 -->
```json
  "actions": [
    {"id": 1, "type": "RunTests", "category": "activity", "label": "pytest",
     "rationale": "Check the release before deploying it.", "result_summary": "24 passed",
     "inputs": [], "outputs": [], "evidence": []},
    {"id": 2, "type": "AskUser", "category": "gateway", "label": "deploy to staging?",
     "rationale": "Deployment needs the user's approval.",
     "inputs": [], "outputs": [], "evidence": []},
    {"id": 3, "type": "Deploy", "category": "activity", "label": "staging",
     "rationale": "Deploy the release.",
     "inputs": [], "outputs": [], "evidence": []}
  ],
```

`deploy_after_approval` is the policy's own passing example: `AskUser`, then
`UserApproval`, then `Deploy`. With the policy as a one-element policy file
(`sources/policies.json` of the example's folder),
`ponens trace check deploy_without_approval.json --policy-file policies.json --json`
gives:

<!-- from: examples/migration/ponens/miniature/sources/traces/deploy_without_approval.verdicts.json -->
```json
[
  {
    "policy_id": "approval_before_deploy",
    "status": "failed",
    "checked_at_action_id": 3,
    "violating_action_ids": [
      3
    ],
    "name": "approval_before_deploy",
    "severity": "error"
  }
]
```

and on `deploy_after_approval` the policy is `passed`. The twin of the policy
and the two traces, without its header (lines 1 to 21: the files it came from
and the disclaimer):

<!-- from: examples/migration/ponens/miniature/miniature.le lines 23-75 -->
```
the target language is: lps.

the maximum time is 10.

the events are:
    step *a step* is a *a kind*; known as step_is_a.
    step *a step* ends; known as step_ends.
    the session ends; known as session_ends.

the fluents are:
    step *a step* was a *a kind*; known as was_a.
    step *a step* has ended; known as has_ended.
    step *a step* meets *a condition*; known as meets.
    the policy *a policy* is broken at step *a step*; known as broken_at.

the knowledge base miniature includes:

% What a trace records, kept to the end of the session.
when step S1 is a K
then step S1 was a K.

when step S1 ends
then step S1 has ended.

% approval_before_deploy (error): G(Deploy → P UserApproval)
% Automated deployments by AI agents should always have a human gate.
step S1 meets "an earlier step is a UserApproval" at a time if
    step S2 has ended at the time
    and S2 < S1
    and step S2 was a UserApproval at the time.

when step S1 ends
    and step S1 was a Deploy
    and it is not the case that step S1 meets "an earlier step is a UserApproval"
then the policy approval_before_deploy is broken at step S1.

scenario deploy_after_approval is:
    % Ponens: every policy of the pack passes on this trace.
    step 1 ends from 3 to 4.
    step 2 is a UserApproval from 4 to 5.
    step 2 ends from 5 to 6.
    step 3 is a Deploy from 6 to 7.
    step 3 ends from 7 to 8.
    the session ends from 8 to 9.

scenario deploy_without_approval is:
    % Ponens (`ponens trace check --json`):
    %     approval_before_deploy: failed at step 3
    step 1 ends from 3 to 4.
    step 2 ends from 5 to 6.
    step 3 is a Deploy from 6 to 7.
    step 3 ends from 7 to 8.
    the session ends from 8 to 9.
```

*Events* are what a scenario observes; *fluents* are facts that hold from one
cycle to the next. In Logical English for LPS a *causal law* is written
`when <event> … then <fluent>`; the glossary's `initiates` form is the same law
in LPS's own syntax (see the [glossary](../reference/glossary.md)). `S1`, `S2`
and `K` are variables.

- **Steps and cycles.** The action with `id` 3 is step 3. An event written
  `from 6 to 7` happens between cycle 6 and cycle 7, and the fluents it starts
  hold from cycle 7. The action at position *k* of the trace has its facts
  from 2*k* to 2*k*+1 and `step … ends` from 2*k*+1 to 2*k*+2; `the session
  ends` follows the last action.
- **Only the atoms of the policies are stated.** `RunTests` and `AskUser`
  occur in no formula here, so step 1 has no fact at all (cycle 2 to 3 is
  empty) and steps 1 and 2 of the second scenario appear only as
  `step 1 ends` and `step 2 ends`.
- **`G`** becomes the trigger `when step S1 ends`: the policy is checked as
  each step ends, as a runtime monitor would check it. The antecedent `Deploy`
  becomes the condition `step S1 was a Deploy`.
- **`P UserApproval`** becomes the named condition `step S1 meets "an earlier
  step is a UserApproval"`: some step `S2` that has ended, with `S2 < S1`, was
  a `UserApproval`. The law fires when this condition fails.
- The comment above each scenario is Ponens's verdict on the same trace.

On the command line of LPS2, with LE2 beside it
(`LPS_LE2_LIB=<your LE2 checkout> ./lps run examples/migration/ponens/miniature/miniature.le --scenario deploy_without_approval`):

```
events/4         [step_ends(1)]
fluents/4        [has_ended(1)]
fluents/5        [has_ended(1)]
events/6         [step_ends(2)]
fluents/6        [has_ended(1),has_ended(2)]
events/7         [step_is_a(3,'Deploy')]
fluents/7        [has_ended(1),has_ended(2),was_a(3,'Deploy')]
events/8         [step_ends(3)]
fluents/8        [has_ended(1),has_ended(2),was_a(3,'Deploy'),has_ended(3),broken_at(approval_before_deploy,3)]
events/9         [session_ends]
fluents/9        [has_ended(1),has_ended(2),was_a(3,'Deploy'),has_ended(3),broken_at(approval_before_deploy,3)]
fluents/10       [has_ended(1),has_ended(2),was_a(3,'Deploy'),has_ended(3),broken_at(approval_before_deploy,3)]

success (success)
```

`events/N` lists the events that ended in cycle *N* and `fluents/N` the state
of cycle *N*; a cycle with no event (5, for step 2, which has no fact) has only
its state. The run uses the `known as` names: `broken_at` is *the policy … is
broken at step …*. The breach holds from cycle 8, after `step 3 ends`. The last
line says that the run reached the maximum time without failing. Asked why the
breach holds, LPS2 names the event, the law and its line:

```
$ ./lps explain examples/migration/ponens/miniature/miniature.le --scenario deploy_without_approval --ask "why(holds(broken_at(approval_before_deploy,3)),8)"
[holds]
broken_at(approval_before_deploy,3) holds at cycle 8
  initiated at cycle 7 and has persisted since — by happens(step_ends(3),7,8)
    initiated causal law at src(examples/migration/ponens/miniature/miniature.le,54,0,le) — initiated(happens(step_ends(A),B,C),broken_at(approval_before_deploy,A),[holds(was_a(A,'Deploy'),B),holds(not(meets(A,"an earlier step is a UserApproval")),B)])
```

The law of line 54 was applied by the event `step 3 ends`, which starts at
cycle 7 (hence *initiated at cycle 7*) and ends at cycle 8, because step 3 was
a `Deploy` and no earlier step was a `UserApproval`. With
`deploy_after_approval` the breach never holds.

## Try it

On the hosted service the translators are available to every signed-in
visitor. On your own installation, start LPS2 with LE2 beside it
([Logical English](../guide/ide.md#logical-english) in the guide to the
editor).

To run the example:

1. Open <https://lps2.logicalcontracts.com/ide?example=migration/ponens/miniature/miniature.le>,
   or select **File ▸ Open example from server…** and open *Approval before
   deploy* among the Ponens twins.
2. Select `deploy_without_approval` in the scenario list next to **Run** (see
   [Running a program](../guide/ide.md#running-a-program)).
3. Click **Run**, then open the **Timeline**. The breach of
   `approval_before_deploy` at step 3 starts in cycle 8.
4. Right-click the bar of the breach to read its explanation.
5. Select `deploy_after_approval` and click **Run** again. No breach appears.

To translate policies of your own:

1. Select **File ▸ Open…** and select a gallery policy, a policy file, or a
   trace with a `policies` list.
2. Read the comment at the top of the document. It counts the policies that
   became laws and those kept as residue. If a trace came with the policies
   but the server has no `ponens` package (the hosted service has none), it
   says that the trace is not a scenario.
3. If the document has no scenario, write one at its end, in the form of the
   scenarios above: for the action at position *k*, its facts from 2*k* to
   2*k*+1 (`step 3 is a Deploy from 6 to 7.`), then `step 3 ends from 7 to 8.`
   with the action's `id`; after the last of *n* actions,
   `the session ends from` 2*n*+2 `to` 2*n*+3. State every fact that the
   policies read: the action types, and the predicates that Ponens would
   compute (see [Differences in meaning](#differences-in-meaning)). A document
   without a scenario has room for 48 actions (`the maximum time is 100.`);
   raise it for a longer trace.
4. Click **Run**.

## How a policy maps to LPS

The table follows the order of the policy-language specification (version 0.2).

| Ponens | Logical English for LPS | Note |
|---|---|---|
| An action of a trace | Events `from` 2*k* `to` 2*k*+1: `step 3 is a Deploy`, `step 3 shows "completed"`, `step 3 comes after step 1 in its chain`; then `step 3 ends` from 2*k*+1 to 2*k*+2 | The action with `id` 3 at position *k* |
| An action type (`Deploy`), or an artifact type of an action's output (`UserApproval`) | `step S1 was a Deploy` | Which atom holds at which action is Ponens's own reading. A type in capitals only is quoted: `step S1 was a "HLR"` |
| A category, status, field or path predicate (`gateway`, `completed`, `rationale ≠ ∅`, `high_stakes_path`) | `step S1 has shown "completed"` | The predicate's words, or its formula text |
| `start_event`, `end_event` | `the trace has shown "start event"` | |
| The artifact graph: `outputs`, `inputs`, `derived_from`, `target_artifact_id` | `artifact X was made by step S1`, `step S1 used artifact X`, `artifact X derived from artifact Y`, `artifact X was a verification goal for artifact Y` | Read by the eight policies that Ponens decides by name |
| `G φ`, `φ` looking only backwards | A law on `when step S1 ends`, concluding `the policy P is broken at step S1` | Checked at each step, as a runtime monitor would |
| `G φ`, `φ` using `F`, `G`, `X` or `U` | The same law on `when the session ends`, for each step `S1` that has ended | Checked at the end of the trace |
| Any other policy (`count(…)`, `∀ r ∈ residuals . …`, `¬∃ …`) | A law on `when the session ends`, concluding `the policy P is broken` | A verdict on the whole trace, with no step |
| `P φ` | `step S1 meets "an earlier step …"`: a step `S2` that has ended, `S2 < S1` | Strictly earlier: §2.8 defines `(τ, i) ⊨ P φ` iff some `j < i` satisfies `φ`, and the evaluator compares `b['id'] < current['id']`. The same for `P_chain`, `P_target` and `H` |
| `H φ`, `H_target φ`, `H_chain φ` | `it is not the case that step S1 meets "an earlier step …"` with the negation of `φ` | See [Differences in meaning](#differences-in-meaning) for the scoped forms |
| `F φ` | `step S1 meets "it or a later step …"`: `S2 >= S1` | This position or a later one (§2.8: `j ≥ i`) |
| `X φ` | The first later step: `S2 > S1`, and no step between | Strong next, as in the evaluator: false at the last action, because no later step exists |
| `φ U ψ` | A step `S2 >= S1` where `ψ` holds, and no step from `S1` up to `S2` where `φ` fails | Strong until: false if `ψ` never holds |
| `φ S ψ` | A step `S2 =< S1` where `ψ` holds, and no step after `S2` up to `S1` where `φ` fails | `ψ` may hold at the current action, as in the evaluator |
| `φ S_last ψ` | A step `S2 < S1` where `φ` holds, and no step from `S2` to before `S1` where `ψ` holds | With no `ψ` before, from the start of the trace |
| `P_chain φ`, `P_target φ` | `step S2 is in the chain of step S1`, `step S2 shares a target with step S1` | The chain and the target are Ponens's reading |
| `¬`, `∧`, `∨`, `→` | `it is not the case that`; `and`; two rules for one named condition; for `G(A → B)`, the conditions of `A` and then `it is not the case that` `B` | Inside a named condition, `A → B` is two rules, `¬A` and `B` |
| `count(φ) ≤ n` | `a number is the count of each S such that …` | |
| `∀ x ∈ residuals . φ` | `item an item of residuals had a value as a field`, negated over the items that fail `φ` | Also `telemetry` and `criteria` |
| The eight policies that Ponens's evaluator decides by name, with code of its own rather than from their formula (`data_flow_integrity`, `goals_reference_valid_artifacts`, `files_modified_consistent`, `generated_tests_require_decomposition`, and four on residuals) | A law written once by hand, following that code | The ledger says *decided by Ponens's code by name* |
| A policy's `oracle` or `reasoner` field | Part of the formula, as Ponens's `effective_formula` makes it | |
| `severity`, `rationale` (else `description`) | The comment above the law: `% id (severity): formula`, then the rationale | Read again on the way back |

### A scoped past operator

`P_chain` becomes a fact of the scenario rather than a comparison of step
numbers. `destructive_actions_confirmed`, one of the default policies:

<!-- from: examples/migration/ponens/ponens_defaults/ponens_defaults.le lines 244-253 -->
```
% destructive_actions_confirmed (error): G(DeleteFile → P_chain UserApproval)
% Prevents accidental data loss. Uses P_chain to ensure the approval is contextually related to the delete, not just a coincidental earlier approval.
step S1 meets "an earlier step in its chain is a UserApproval" at a time if
    step S2 is in the chain of step S1 at the time
    and step S2 was a UserApproval at the time.

when step S1 ends
    and step S1 was a DeleteFile
    and it is not the case that step S1 meets "an earlier step in its chain is a UserApproval"
then the policy destructive_actions_confirmed is broken at step S1.
```

The scenario states which earlier actions are in each action's dependency
chain (`step 10 comes after step 2 in its chain`), as Ponens computes it from
the trace's lineage.

### A forward-looking formula

A policy whose body looks forward can be decided only when the trace ends, so
its law fires on `the session ends`:

<!-- from: examples/migration/ponens/ponens_defaults/ponens_defaults.le lines 140-154 -->
```
% animation_state_deterministic (info): G(Formalize ∧ animation_state → F(Verify ∧ deterministic))
% Non-deterministic animations cause visual glitches: elements stuck mid-transition, competing animations, or states that depend on timing. Verifying determinism ensures consistent UX.
step S1 meets "it or a later step is a Verify and shows deterministic" at a time if
    step S2 has ended at the time
    and S2 >= S1
    and step S2 was a Verify at the time
    and step S2 has shown "deterministic" at the time.

when the session ends
    and step S1 has ended
    and step S1 was a Formalize
    and step S1 has shown "animation state"
    and it is not the case that step S1 meets "it or a later step is a Verify and shows deterministic"
then the policy animation_state_deterministic is broken at step S1.
```

### A formula over the whole trace

`count(ToolCall) ≤ 20`, from the Agentic AI Runtime Governance pack, has no
`G`, so the breach belongs to the trace rather than to a step:

<!-- from: examples/migration/ponens/agentic_ai_runtime_governance/agentic_ai_runtime_governance.le lines 301-311 -->
```
% tool_call_budget (warning): count(ToolCall) ≤ 20
% Amber / flag: approaching the tool-call budget is a near-miss that should notify human oversight and increment the session-level escalation counter, short of a halt.
the trace meets "the number of steps that is a ToolCall is at most 20" at a time if
    a number is the count of each S such that
        step S has ended at the time
        and step S was a ToolCall at the time
    and the number =< 20.

when the session ends
    and it is not the case that the trace meets "the number of steps that is a ToolCall is at most 20"
then the policy tool_call_budget is broken.
```

## Differences in meaning

At finite-trace boundaries the twin follows Ponens's evaluator: `P`, `H` and
the scoped past operators are strict, `F` includes the current action, `X` and
`U` are strong (see the table above). The differences are these:

- **Two values, not three.** The evaluator gives `undetermined` when a formula
  turns on a fact that the trace does not record (§5.1). The twin is
  two-valued: the scenario states only the atoms that Ponens evaluates to
  true, so an unrecorded fact is false, and the twin either records a breach or
  does not. No trace of the check produced `undetermined`. `undetermined` is
  not the `unknown` status of [What is not translated](#what-is-not-translated),
  which Ponens gives a policy that it cannot parse.
- **A pass that does not apply.** Ponens reports a policy whose trigger never
  occurs as `passed` with `applicable: false`. The twin records no breach, as
  for any pass, and keeps no trace of the difference.
- **`H_target` and `H_chain` are not scoped.** At the commit checked, Ponens's
  parser reads both as `H` (its source marks the scope as still to do), and
  the twin follows the evaluator rather than §2.3. No gallery policy uses
  either operator.
- **When a breach appears.** A policy that looks only backwards is decided
  when each step ends. A policy that looks forward, or one over the whole
  trace, is decided when the session ends. The step that a breach names is the
  same in both cases.
- **The reading of an action is Ponens's.** Whether `completed` holds (the
  evaluator looks for *pass* or *completed* in `result_summary`), whether a
  path is a `high_stakes_path`, which actions are in a dependency chain: the
  twin computes none of these and receives them as facts of the scenario. In a
  scenario written by hand, the policies are decided on the facts you state,
  which may differ from what Ponens reads from the same JSON.

## What is not translated

- **One policy.** `two_person_approval_for_infra`, one of the default
  policies, compares two approvers
  (`P(UserApproval ∧ approver_2 ∧ approver_2 ≠ approver_1)`). Ponens's parser
  rejects the formula at the commit checked, and `ponens trace check` reports
  the policy as `unknown`. The twin keeps the formula as a comment with no law,
  and the ledger marks it *residue*.
- **The trace format.** The translator does not read the JSON of a trace
  itself. It asks Ponens's own code, through the installed `ponens` package,
  which atom holds at which action and which actions are in each chain and on
  each target. Without the package a trace opens as laws with no scenario, and
  the comment at the top says why; the document then has room for a scenario
  written by hand (see [Try it](#try-it)).
- **The other parts of Ponens.** Goal contracts, grades, signatures and review
  cases are not translated. The acceptance criteria of a trace's goals enter
  only as the collection `criteria`, which a policy can quantify over.

## Back to Ponens

**Misc ▸ Export to another system… ▸ Ponens** writes every law that records a
breach (`the policy P is broken at step S`, or `the policy P is broken`) as one
policy, and its named conditions as the sub-formulas. For the example it
writes:

```json
[
  {
    "description":"Automated deployments by AI agents should always have a human gate.",
    "formula":"G(Deploy → P(UserApproval))",
    "kind":"trace_invariant",
    "le_source":"Logical English lines 49, 54",
    "name":"approval_before_deploy",
    "policy_id":"approval_before_deploy",
    "scope":"trace",
    "severity":"error"
  }
]
```

Saved as `policies.json` and given to `ponens trace check --policy-file`, this
file gives the original verdicts on both traces: failed at action 3, and
passed.

- The formula is printed again from its parse: `P(UserApproval)` for
  `P UserApproval`, the same formula.
- `severity` and `description` come from the comment above the law. The twin's
  comment holds the gallery's `rationale` (its `description` when there is no
  rationale), so the written-back `description` is the original rationale, and
  the original `description` is not kept. A law without that comment is an
  `error` with an empty description. The gallery's other fields (`name` as a
  title, `category`, `tags`, `examples`, `language_level`, `author`) are not
  written.
- `le_source` gives the program lines of the law and of the conditions it
  uses; Ponens reads past a key that it does not know.
- The eight policies that the evaluator decides by name are written back with
  the gallery's formula, whatever their laws say.

The export is refused, with a problem at the line of each law concerned and no
file written, when a law cannot be written as a formula: a policy concluded by
two laws, or a law with a condition that the writer does not recognise (a
comparison of step numbers such as `S1 > 2`, or a named condition that no rule
defines). Change or remove the law and export again.

## How the translation was checked

A script, `migration/ponens/ponens_gate.py` in LE2, compared the twins with
Ponens's evaluator, `ponens trace check --policy-file … --json`, at commit
`2f91978` of Ponens (13 October 2026). It last ran on
5 December 2026. For each pack, and for the default policies, it wrote the
policy file, built the twin with all 53 example traces of Ponens as
scenarios, ran each scenario in LPS2, and compared, policy by policy:

- a policy that Ponens fails must be broken in the twin, and a policy that it
  passes must not be;
- for a failed `G(φ)`, the steps at which the twin records the breach must be
  exactly the `violating_action_ids`.

Each pack ran on all 53 traces, its own and those of the other packs. The unit
is one verdict: one policy on one trace, `passed` or `failed`.

| Policies | Verdicts compared | The same in the twin | The same with the policies written back |
|---|---|---|---|
| Agentic AI Runtime Governance (21) | 1,113 | 1,113 | 1,113 |
| Apply Formal Methods (8) | 424 | 424 | 424 |
| CERT C/C++ Secure Coding (11) | 583 | 583 | 583 |
| CMS AI Guidance (13) | 689 | 689 | 689 |
| DO-178C Software Assurance (19) | 1,007 | 1,007 | 1,007 |
| MiFID II AI in Investment Services (14) | 742 | 742 | 742 |
| Supervisory Recordkeeping & Disclosure (11) | 583 | 583 | 583 |
| FIX Certification (12) | 636 | 636 | 636 |
| JSF Air Vehicle C++ (12) | 636 | 636 | 636 |
| MISRA C (12) | 636 | 636 | 636 |
| MISRA C++ (12) | 636 | 636 | 636 |
| NIST AI Risk Management Framework (15) | 795 | 795 | 795 |
| NIST SSDF (14) | 742 | 742 | 742 |
| The default policies (38 of 39) | 2,014 | 2,014 | 2,014 |
| **All (212 policies × 53 traces)** | **11,236** | **11,236** | **11,236** |

Of the 11,236 verdicts, 9,735 are `passed` and 1,501 `failed`; 1,199 of the
failures name their violating actions, and the twin names the same steps for
each. The other 53 verdicts of the run are `unknown`: they are
`two_person_approval_for_infra` on each trace (see
[What is not translated](#what-is-not-translated)), and are not counted. The
last column is the way back: each twin written back as a policy file, and
Ponens run again on the same traces with it. The results are in
`migration/ponens/runs/gate/` of LE2.

## The published twins

`examples/migration/ponens/` in LPS2 has one folder for each of the 13 packs,
`ponens_defaults` for the default policies, and `miniature`, the example of
this guide. Its `README.md` lists the packs with their numbers of policies and
traces; **File ▸ Open example from server…** lists them among the Migration
twins. Each folder has the twin, its ledger (`.ledger.json`, `.ledger.md`), a
README, and `sources/`:

- copied from Ponens without changes: the policies (`policies/*.json`),
  Ponens's `LICENSE` and, for a pack, `pack.json`, `organization.json` and the
  pack's description from Ponens's `spec/` folder (`ESMA_MIFID_AI_PACK.md` and
  the like);
- made for the twin: `policies.json`, the policies as one policy file, and a
  `.verdicts.json` beside each trace of `traces/`, the output of
  `ponens trace check --json`.

A published twin has the pack's own example traces as scenarios (2 to 14 of
them), not all 53 of the check. The traces of `miniature` were written for
this guide.

## See also

- Ponens: <https://ponens.dev>, its [gallery of policies](https://ponens.dev/gallery/)
  and its [organisations](https://ponens.dev/organizations/). The policy
  language is specified in `spec/POLICY_LANGUAGE_v0_2.md` of its source,
  linked from the site.
- [Other systems and LPS](index.md), the map of the translators.
- [How a program runs](../tutorials/how-lps-runs.md), for what happens in each
  cycle.
- [Logical English for LPS](../reference/le-for-lps.md), the language the twins
  are written in.
