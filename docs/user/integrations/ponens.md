# Ponens policies and LPS

*Kind: migration guide · Audience: authors of Ponens policies · Status: current (checked 2026-12-08)*

This guide is for authors of Ponens policies, who know the policy language
(LTLf, linear temporal logic over finite traces, with the scoped-past
operators) and the trace format. The translator reads a policy, a policy pack
or a trace that carries its policies, and writes a program of Logical English
for LPS (the Logic Production System), its *twin*. Each policy becomes a
causal law that records a breach, `the policy P is broken at step S`, and each
trace becomes a scenario. LPS2 runs the scenario cycle by cycle, shows each
breach on a timeline at the action where the policy failed, and explains the
breach from the law and the facts of the trace. **Misc ▸ Export to another
system… ▸ Ponens** writes such a program back as a policy file for
`ponens trace check --policy-file`. The trace format itself is read by
Ponens's own code, not translated; see
[What is not translated](#what-is-not-translated).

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
| Checked against | `ponens trace check --json`, Ponens at commit `2f91978` (13 October 2026; its command-line tool is version 1.22.0 at that commit) |
| Result | 11,236 of 11,236 pass/fail verdicts the same: 212 of the gallery's 213 policies, each on 53 traces, with the same violating actions; the policies written back give the same 11,236 verdicts (5 December 2026) |
| Twins | `examples/migration/ponens/` in LPS2: the 13 packs, the policies of no pack, and one miniature |
| Licence of the twins | Each folder keeps Ponens's MIT licence for the policies it was written from (`sources/LICENSE`); LPS2 is under the Apache License 2.0 |

The translator is in LE2's repository, `migration/ponens/`, open source under
the Apache License 2.0. Developer detail (the files, the checking script, the parts
that follow Ponens's code) is in its
[README](https://github.com/LogicalContractsOrg/LogicalEnglish2/blob/main/migration/ponens/README.md).
The words *twin*, *ledger*, *residue block* and the three verdicts are defined
in [the ideas you will meet](index.md#the-ideas-you-will-meet). In LPS2's other
documents a *trace* is the record of a run of an LPS program; in this guide it
is always a Ponens trace.

## A small example

`approval_before_deploy` is one of the gallery's policies that belong to no
pack. This is the gallery's file, without changes:

<!-- from: examples/migration/ponens/miniature/sources/policies/approval_before_deploy.json -->
```json
{
  "id": "approval_before_deploy",
  "name": "Approval Before Deploy",
  "category": "workflow",
  "severity": "error",
  "description": "Deployment actions require explicit user approval.",
  "formula": "G(Deploy → P UserApproval)",
  "language_level": "pure_temporal",
  "rationale": "Automated deployments by AI agents should always have a human gate.",
  "tags": [
    "deployment",
    "approval",
    "safety"
  ],
  "examples": {
    "passes": "AskUser('deploy to staging?') → UserApproval → Deploy",
    "fails": "Deploy without prior user approval"
  },
  "domain": "general",
  "author": {
    "name": "Matt Bray",
    "github": "mattjbray"
  },
  "date_added": "2026-03-22",
  "downloads": 100
}
```

Two traces of three actions were written for the example. In the first, the
agent runs the tests, asks the user, and deploys with no approval recorded:

<!-- from: examples/migration/ponens/miniature/sources/traces/deploy_without_approval.json -->
```json
{
  "trace_id": "trace-deploy-without-approval",
  "spec_version": "1.15",
  "assistant": "example-agent",
  "model": "example-model",
  "timestamp": "2026-12-08T10:00:00Z",
  "title": "Deploy to staging after asking, with no approval",
  "trigger": {"type": "TaskReceived", "description": "Deploy the release to staging"},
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
  "artifacts": [],
  "outcome": {"type": "ProcessCompleted", "summary": "Deployed to staging."},
  "files_modified": []
}
```

The second, `deploy_after_approval.json`, is the policy's own passing example:
`AskUser`, then `UserApproval`, then `Deploy`. Ponens fails the policy on the
first trace and passes it on the second. This is its verdict on the first
(`ponens trace check deploy_without_approval.json --policy-file policies.json --json`):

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

This is the twin that the translator writes for the policy and the two traces,
with its header omitted (lines 1 to 21: where the files are, and the
disclaimer that every twin carries):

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

Read the twin from the declarations down. *Events* are what a scenario
observes; *fluents* are facts that hold from one cycle to the next; a *causal
law* (`when … then …`) says which fluent an event starts (see the
[glossary](../reference/glossary.md)).

1. Each action of a trace is a step, numbered by its `id`. What Ponens reads
   at the action becomes events of one cycle (`step 3 is a Deploy`), and
   `step 3 ends` follows in the next cycle. The two laws under *What a trace
   records* keep these facts as fluents to the end of the session.
2. The formula's `G` becomes the law's trigger, `when step S1 ends`: the
   condition is checked at every step. The antecedent `Deploy` becomes the
   condition `step S1 was a Deploy`, and the law fires when the consequent,
   `P UserApproval`, does not hold.
3. `P UserApproval` becomes a named condition, `step S1 meets "an earlier step
   is a UserApproval"`, defined by a rule: some step `S2` that has ended, with
   `S2 < S1`, was a `UserApproval`. `S1`, `S2` and `K` are variables (in
   Logical English a short name in capitals is a variable).
4. Only the atoms of the policies are stated. `RunTests` and `AskUser` occur
   in no formula of this policy, so steps 1 and 2 of the first trace appear
   only as `step 1 ends` and `step 2 ends`.
5. The comment above each scenario is Ponens's verdict on the same trace.

Run the first scenario, and the breach appears when step 3 ends, in cycle 8
(`./lps run examples/migration/ponens/miniature/miniature.le --scenario
deploy_without_approval` in LPS2's folder):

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

The command line uses the `known as` names (`broken_at` for *the policy … is
broken at step …*). Asked why the breach holds in cycle 8, LPS2 names the
event, the law and its line in the twin:

```
$ ./lps explain examples/migration/ponens/miniature/miniature.le --scenario deploy_without_approval --ask "why(holds(broken_at(approval_before_deploy,3)),8)"
[holds]
broken_at(approval_before_deploy,3) holds at cycle 8
  initiated at cycle 7 and has persisted since — by happens(step_ends(3),7,8)
    initiated causal law at src(examples/migration/ponens/miniature/miniature.le,54,0,le) — initiated(happens(step_ends(A),B,C),broken_at(approval_before_deploy,A),[holds(was_a(A,'Deploy'),B),holds(not(meets(A,"an earlier step is a UserApproval")),B)])
```

The law of line 54 fired because step 3 was a `Deploy` and no earlier step was
a `UserApproval`. On the second scenario the same question with `why_not`
reports that the breach never held. Both runs were made on 8 December 2026.

## Try it

On the hosted service the translators are available to every signed-in
visitor (see [the sign-in](index.md#the-ideas-you-will-meet)). On your own
installation, start LPS2 with LE2 beside it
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

On the command line of your own installation the same run is
`LPS_LE2_LIB=<your LE2 checkout> ./lps run examples/migration/ponens/miniature/miniature.le --scenario deploy_without_approval`.

> **Note.** When the document has no scenario (a policy opened without a trace,
> or a trace that the server could not read), the translator at present
> leaves out three things that a scenario needs: the law
> `when step S1 ends then step S1 has ended.`, the declaration of the event
> `the session ends`, and a maximum time long enough (it writes 4). Copy the
> first two from the twin above, and set `the maximum time` to 2*n*+4 for *n*
> steps, before you run a scenario that you wrote. Without the law, a `P(…)`
> condition is never true, and in the example every `Deploy` is a breach.

To translate policies of your own:

1. Select **File ▸ Open…** and select a gallery policy, a policy file, or a
   trace with a `policies` list.
2. Read the comment at the top of the document. It counts the policies that
   became laws and those kept as residue. When the trace could not be read as
   a scenario (the server has no `ponens` package), it says so.
3. If the document has no scenario, write one before its end, in the form of
   the scenarios above: the facts of the action at position *k* from cycle 2*k*
   to 2*k*+1, `step N ends` (N the action's `id`) from 2*k*+1 to 2*k*+2, and `the session ends`
   from 2*n*+2 to 2*n*+3 after the last of *n* steps.
4. Click **Run**.

## How a policy maps to LPS

The table follows the order of the policy-language specification (version 0.2).

| Ponens | Logical English for LPS | Note |
|---|---|---|
| An action of a trace | Events of one cycle: `step 3 is a Deploy`, `step 3 shows "completed"`, `step 3 comes after step 1 in its chain`; then `step 3 ends` | The action with `id` 3 is step 3. The action at position *k* is read in cycle 2*k*, and ends in cycle 2*k*+1 |
| An action type (`Deploy`), or an artifact type of an action's output (`UserApproval`) | `step S1 was a Deploy` | Which atom holds at which action is Ponens's own reading. A type in capitals only is quoted: `step S1 was a "HLR"` |
| A category, status, field or path predicate (`gateway`, `completed`, `rationale ≠ ∅`, `high_stakes_path`) | `step S1 has shown "completed"` | The predicate's words, or its formula text |
| `start_event`, `end_event` | `the trace has shown "start event"` | |
| The artifact graph: `outputs`, `inputs`, `derived_from`, `target_artifact_id` | `artifact X was made by step S1`, `step S1 used artifact X`, `artifact X derived from artifact Y`, `artifact X was a verification goal for artifact Y` | Read by the eight policies that Ponens decides by name |
| `G φ`, `φ` looking only backwards | A law on `when step S1 ends`, concluding `the policy P is broken at step S1` | Checked at each step, as a runtime monitor would |
| `G φ`, `φ` using `F`, `G`, `X` or `U` | The same law on `when the session ends`, for each step `S1` that has ended | Checked at the end of the trace |
| Any other policy (`count(…)`, `∀ r ∈ residuals . …`, `¬∃ …`) | A law on `when the session ends`, concluding `the policy P is broken` | A verdict on the whole trace, with no step |
| `P φ` | `step S1 meets "an earlier step …"`: a step `S2` that has ended, `S2 < S1` | Strictly earlier, as in §2.8 of the specification |
| `H φ`, `H_target φ`, `H_chain φ` | `it is not the case that step S1 meets "an earlier step …"` with the negation of `φ` | See [Differences in meaning](#differences-in-meaning) for the scoped forms |
| `F φ` | `step S1 meets "it or a later step …"`: `S2 >= S1` | |
| `X φ` | The first later step: `S2 > S1`, and no step between | |
| `φ U ψ`, `φ S ψ`, `φ S_last ψ` | A step where `ψ` holds, and a second named condition, *a step between them where `φ` fails*, negated | |
| `P_chain φ`, `P_target φ` | `step S2 is in the chain of step S1`, `step S2 shares a target with step S1` | The chain and the target are Ponens's reading |
| `¬`, `∧`, `∨`, `→` | `it is not the case that`; `and`; two rules for one named condition; for `G(A → B)`, the conditions of `A` and then `it is not the case that` `B` | Inside a named condition, `A → B` is two rules, `¬A` and `B` |
| `count(φ) ≤ n` | `a number is the count of each S such that …` | |
| `∀ x ∈ residuals . φ` | `item an item of residuals had a value as a field`, negated over the items that fail `φ` | Also `telemetry` and `criteria` |
| The eight policies decided by name (`data_flow_integrity`, `goals_reference_valid_artifacts`, `files_modified_consistent`, `generated_tests_require_decomposition`, and four on residuals) | A law written by hand once, following Ponens's code | The ledger says *structural* |
| A policy's `oracle` or `reasoner` field | Part of the formula, as Ponens's `effective_formula` makes it | |
| `severity`, `rationale` (else `description`) | The comment above the law: `% id (severity): formula`, then the rationale | Read again on the way back |

### A scoped past operator

`P_chain` becomes a fact of the scenario rather than a comparison of step
numbers. `destructive_actions_confirmed`, from the policies of no pack:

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

- **Two values, not three.** Ponens's evaluator is three-valued (strong Kleene,
  specification §5.1): a fact that the trace does not record is *unknown*, and
  a formula whose value turns on it is `undetermined`. The twin is two-valued:
  the scenario states only the atoms that Ponens evaluates to true, so an
  unknown atom is false. Where Ponens reports `undetermined`, the twin either
  records a breach or does not. No trace of the check produced an
  `undetermined` verdict.
- **`not_applicable` is not distinguished.** Ponens reports a policy whose
  trigger never occurs as `passed` with `applicable: false`. The twin records
  no breach, as for any pass.
- **`H_target` and `H_chain` are not scoped.** At the commit checked, Ponens's
  parser reads both as `H` (its own source marks the scope as to do), and the
  twin follows the evaluator rather than §2.3 of the specification. No gallery
  policy uses either operator.
- **When a breach appears.** A policy that looks only backwards is decided when
  each step ends, so its breach appears at that step's cycle. A policy that
  looks forward, or one over the whole trace, is decided at the end of the
  session. The step that the breach names is the same in both cases.
- **The reading of an action is Ponens's.** Whether `completed` holds (Ponens
  looks for *pass* or *completed* in `result_summary`), whether a path is a
  `high_stakes_path`, which actions are in a dependency chain: the twin does
  not compute any of these. It receives them as facts of the scenario. A
  scenario written by hand has to state them, and the twin then decides the
  policies on those facts, which may differ from what Ponens would read from
  the same JSON.

## What is not translated

- **One policy.** `two_person_approval_for_infra`, among the policies of no
  pack, compares two approvers
  (`P(UserApproval ∧ approver_2 ∧ approver_2 ≠ approver_1)`). Ponens's parser
  rejects the formula at the commit checked, and `ponens trace check` reports
  the policy as `unknown`. The twin keeps the formula as a comment with no law,
  and the ledger marks it *residue*.
- **The trace format.** The translator does not read the JSON of a trace
  itself. It asks Ponens's own code, through the installed `ponens` package,
  which atom holds at which action and which actions are in each chain and on
  each target. Without the package a trace opens as laws with no scenario, and
  the comment at the top says why. A scenario that you write by hand must state
  these facts (see [Try it](#try-it)).
- **The other parts of Ponens.** Goal contracts, grades, signatures and review
  cases are not translated. The acceptance criteria of a trace's goals enter
  only as the collection `criteria`, which a policy can quantify over.

## Back to Ponens

**Misc ▸ Export to another system… ▸ Ponens** writes every law that records a
breach (`the policy P is broken at step S`, or `the policy P is broken`) as one
policy, and its named conditions as the sub-formulas. For the example above it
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

On both traces of the example, this file gives the verdicts of the original
policy (failed at action 3; passed). Notice three things:

1. The severity and the description come from the comment above the law; a
   law without that comment is an `error` with no description. The gallery's
   other fields (`name` as a title, `category`, `tags`, `examples`,
   `language_level`, `author`) are not written.
2. `le_source` gives the lines of the law and of the conditions it uses. Ponens
   reads past a key that it does not know.
3. The eight policies that Ponens decides by name are written back with the
   gallery's formula for each, whatever their laws say: Ponens decides them by
   their name, not by the formula.

A policy is one formula, so a policy with two laws (two sentences that
conclude `the policy P is broken` for the same `P`) cannot be written: each of
its laws is a problem at its line, and nothing is written.
**Write anyway, with residues** then writes the other policies without it. A
law with a condition that the writer does not recognise, for example one that
compares step numbers (`S1 > 2`) or names a condition that no rule defines, is
at present left out of the file without a problem. Compare the count in the
export's note ("N policies") with the number of policies you expect.

## How the translation was checked

A script, `migration/ponens/ponens_gate.py` in LE2, compared the twins with
Ponens's evaluator, `ponens trace check --policy-file … --json`, at commit
`2f91978` of Ponens (13 October 2026). It last ran on
5 December 2026. For each pack, and for the policies of no pack, it wrote the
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
| Policies of no pack (38 of 39) | 2,014 | 2,014 | 2,014 |
| **All (212 policies × 53 traces)** | **11,236** | **11,236** | **11,236** |

Of the 11,236 verdicts, 9,735 are `passed` and 1,501 `failed`; 1,199 of the
failures name their violating actions, and the twin names the same steps for
each. The other 53 verdicts of the run are `unknown`: they are
`two_person_approval_for_infra` on each trace (see
[What is not translated](#what-is-not-translated)), and are not counted. The
last column is the way back: each twin written back as a policy file, and
Ponens run again on the same traces with it. The results are in
`migration/ponens/runs/gate/` of LE2, one folder for each pack and
`summary.txt`.

The pack names are those of Ponens's gallery; AI is artificial intelligence,
CERT the secure-coding standard of the Software Engineering Institute (SEI), CMS the US Centers for
Medicare & Medicaid Services, MiFID II the EU's Markets in Financial
Instruments Directive, MISRA the Motor Industry Software Reliability
Association's guidelines, DO-178C the RTCA standard for airborne software,
JSF the Joint Strike Fighter, NIST the US National
Institute of Standards and Technology, SSDF its Secure Software Development
Framework, and FIX the Financial Information eXchange protocol.

## The published twins

`examples/migration/ponens/` in LPS2 has one folder for each of the 13 packs,
one, `ponens_defaults`, for the 39 policies of no pack, and `miniature`, the
example of this guide. The folder's `README.md` lists the packs with their
numbers of policies and traces, and **File ▸ Open example from server…** lists
them under the Migration twins. Each folder has the twin, its ledger
(`.ledger.json` and `.ledger.md`), a README (for a pack, with the text that
the pack follows), and `sources/`:

- the policies of the pack as Ponens publishes them, its specification and the
  page of its organisation, and Ponens's `LICENSE`, all copied without changes;
- the pack's own example traces, with `.verdicts.json`, the output of
  `ponens trace check --json` on each (made for the twin);
- `policies.json`, the pack's policies as one policy file (made for the twin).

A published twin has the pack's own traces as scenarios (2 to 14 of them),
not all 53 of the check. The traces of `miniature` were written for this guide.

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
