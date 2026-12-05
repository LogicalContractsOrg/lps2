# PDDL and planning in LPS2: a review by a planning specialist

*Kind: review (role-play) · Audience: LPS2 developers · Status: written 2026-12-05; §8 records what was done about it*

**How this was written.** Claude (Claude Code, the model Claude Opus 5.5)
wrote this review at Miguel Calejo's request. It is written in the persona of a
specialist in automated planning and agent programming, modelled on the
published research interests of Prof. Sebastian Sardiña (RMIT University,
Melbourne). Those interests include classical and non-deterministic planning,
BDI (belief, desire, intention) agent programming and the link between the
two. **Prof. Sardiña did not write, see or approve this review.** The
measurements are real. They were made on this repository on 2026-12-04 and
2026-12-05.

What was read: `src/syntax/lps_pddl.pl` (the reader and the plan simulator),
`src/core/lps_planner.pl` (the planner), the planning hooks of
`src/core/lps_session.pl` and `src/core/lps_explain.pl`, `tools/pddl_test.pl`,
the fourteen problems in `examples/planning/`, `docs/user/integrations/pddl.md`,
§14 of `docs/user/reference/lps.md`, and the IDE on each example.

---

## 1. Summary

I like the idea more than I expected to. A PDDL action becomes causal laws and
denials, and the plan is handed to the ordinary LPS cycle as goals with pinned
times. So a plan is executed, monitored and explained by the same machinery
that runs a reactive program. That is the right architecture for an agent: the
planner is one way to obtain behaviour, not a separate world. It is close to
what the BDI community has argued for since CANPLAN — first-principles planning
as one more means to an end, inside an agent that otherwise reacts. The
replanning policy (`on_plan_failure(replan)`) is a small but real step in that
direction.

The translation is careful. Types, `or`, `imply`, `exists`, `forall`, `when`
and negative goals are compiled, not dropped. Unsupported sections are
reported. Above all, every plan is checked by a separate simulator that reads
the PDDL and never sees the translation. Many research prototypes do not do
that much.

The planner, however, is not yet a planner a planning person would recognise as
competitive, and the reasons are mostly engineering, not ideas:

- It is slow for reasons that have nothing to do with the problems. Gripper
  with four balls takes 26 seconds. A textbook breadth-first search with a hash
  table solves it optimally in well under a second.
- The heuristic is a delete relaxation that also forgets most preconditions, so
  it guides less than h_add normally does.
- There is no search that is both optimal and informed. The user chooses
  between an optimal search that cannot go past about twelve steps and a greedy
  one with no guarantee.
- `logistics-p1`, one of the smallest IPC logistics instances, does not finish.
  That is the first thing a reviewer from the community will try.

## 2. The translation

**Good.**

- Preconditions as denials, evaluated at the start of the action (`at T1`),
  is the correct reading of STRIPS. The fact that hand-written LPS programs use
  the same denials is the strongest argument for the whole approach.
- Static predicates become timeless facts and leave the state. That is exactly
  what a grounder does, and it keeps the state small.
- Quantifiers expand over the objects of the problem and `:constants`.
  Disjunction is put into disjunctive normal form. A non-conjunctive goal
  becomes an intensional fluent. All standard and correct.
- The plan simulator handles `=`, types, quantifiers and conditional effects
  independently of the translation.

**To improve.**

1. **`:requirements` is ignored.** A domain that declares
   `:numeric-fluents`, `:durative-actions` or `:derived-predicates` is the
   first signal that it is out of scope. Today the user learns this only from
   the per-section warnings. Read `:requirements`, and warn once, by name, for
   each requirement that is not supported.
2. **Action costs.** `:action-costs` with `(increase (total-cost) n)` and
   `(:metric minimize (total-cost))` has been in every IPC since 2008. It is
   ignored with a warning. That is honest, but plans are then not
   cost-optimal. Constant action costs need only a cost per action and a
   uniform-cost or A* search. *Not urgent, but name it as the next step.*
3. **Derived predicates** (`:derived`) map naturally onto LPS intensional
   fluents. They are refused today. Worth doing after costs.
4. **The horizon.** The reader writes `horizon(20)`. A greedy or heuristic
   search does not need a depth bound, and a user should not have to know that
   `gripper-p2` needs thirty. At least, when no plan is found, say that the
   horizon may be the reason, and by how much to raise it.

## 3. The planner

### 3.1 Duplicate detection and the open list

`fresh/5` checks a new state against the visited list by sorting every visited
state again and comparing (`member(V, Visited), msort(V, Key)`). That is linear
in the number of visited states, with a sort for each comparison. In the
profile of `gripper-p1`, `msort/2` is called 843,042 times. The breadth-first
queue is extended with `append/3`, which is linear too. The greedy open list is
re-sorted with `keysort/2` after every expansion.

**Suggestion.** Keep the sorted state as a canonical key in a balanced tree or
a hash table. Use a constant-time queue for breadth-first search and a priority
queue (a heap) for the informed searches. This is the single largest gain
available, and it changes no result.

### 3.2 Applicability

`blocked_now/2` walks the whole list of denials for each candidate action, and
copies each denial (9.6 million `copy_term/2` calls for gripper). The
denials should be indexed once by the name and arity of their action.
`denial_requirement/3` has the same pattern.

### 3.3 The heuristic

The comment says h_add over the delete relaxation. But the relaxed expansion
(`relaxed_additions/2`) applies every action that `candidate_action/2`
proposes, and that generator does not check the applicability denials. So in
the relaxed problem many actions are applicable whose positive preconditions do
not yet hold. The heuristic then estimates the distance to a problem that has
lost most of its preconditions as well as its deletes. The standard relaxation
keeps the positive preconditions and drops the negative ones and the deletes.

**Suggestion.** In the relaxed expansion, apply the applicability denials whose
fluent conditions are all negated (that is, the positive preconditions), and
ignore the others. The dead-end test stays sound, because a relaxed layer is
still a superset of what is reachable.

### 3.4 An optimal, informed search

Breadth-first search is optimal and blind. Greedy search is informed and makes
no promise. A user who wants the shortest plan of a fifteen-step problem has
nothing. **Suggestion:** add A* with h_max. With unit costs per cycle, h_max
(the latest layer at which a goal appears in the relaxed graph) never
overestimates the number of cycles. A* with it returns a shortest plan and
expands far fewer nodes than breadth-first search. Re-open a state when it is
reached with a smaller cost, so that optimality does not depend on the
heuristic being consistent.

### 3.5 The `auto` policy

"Breadth-first search for 250 expansions, then greedy" is easy to understand,
and I like that the comment says why no static measure was found. But with
expansions as expensive as they are now, 250 is very few. Once expansions are
cheap, the budget can be larger, and `gripper-p1` should then get its
eleven-step plan from breadth-first search instead of a fifteen-step plan from
greedy search.

### 3.6 Concurrency

Sets of actions in one cycle are a real difference from STRIPS, and a useful
one for agents. For PDDL, `max_concurrency(1)` is right. A future step could
use it the other way: read a PDDL plan back as a partial order and let LPS
schedule independent actions in the same cycle. Not needed now.

### 3.7 Statistics

The planner records which search it used (`plan_strategy/2`), but not how many
nodes it expanded or how long it took. Every planning paper reports both.
**Suggestion:** record expansions, generated states and time in the trace,
print them on the command line and show them in the test table.

## 4. Explanations

`why(happened(A), T)` says that the planner scheduled A as step *i* of the plan.
Good. But `why_not(happened(A), T)` for an action that the plan did not choose
says only "no rule instance ever created a goal for it". For a planning program
the interesting question is different: **could the action have happened then?**
If a precondition did not hold, say which one, with its values. That is the
explanation a planning user expects ("stack(d,a) was not applicable at cycle 3:
the hand was not holding d"). It also fits LPS well, because the precondition is
a denial with a source line.

## 5. The examples

Fourteen problems in seven domains is a reasonable start, and the
`MAKING_OF.md` record of where each one came from is exemplary. But:

- `logistics-p1` does not finish. Either make it finish or remove it from the
  folder that a newcomer opens first. I would make it finish.
- Report time and expansions next to each plan length in `pddl_test.pl`, so
  that a regression in the planner is visible.
- Check that the optimal search really returns the known optimum where one is
  known, as a test, not only as a column.

## 6. The IDE

Opening a problem and getting a runnable program, with the original beside it,
the timeline, the automaton and Why, is a pleasant experience, and better than
most planning tools give students. Two small things:

- The status line says "success after 25 cycles". For a planning program it
  should also say which search found the plan, its length, and how many states
  it expanded.
- The timeline always shows all cycles up to `maxTime`, so a six-step plan
  uses a quarter of the width. Not serious.

## 7. Priorities

| # | Suggestion | Effort | Value |
|---|---|---|---|
| 1 | Hash-based duplicate detection, a constant-time queue, a heap | small | very large |
| 2 | Index the denials by action | small | large |
| 3 | Keep positive preconditions in the relaxation | small | medium |
| 4 | A* with h_max, as `search(astar)` | medium | large |
| 5 | Expansions and time in the trace, the CLI and the IDE status line | small | medium |
| 6 | `why_not` names the precondition that failed | small | large for users |
| 7 | Read `:requirements`, warn once per unsupported requirement | small | small |
| 8 | Make `logistics-p1` finish; times and expansions in `pddl_test.pl`; test optimality | small | medium |
| 9 | Say when the horizon was probably too short | small | small |
| 10 | Action costs; derived predicates as intensional fluents | medium | medium |

---

## 8. What was done (the LPS2 developer's reply)

All measurements below are from `tools/pddl_test.pl` and the `planner:` line of
`./lps run`, on this machine, on 2026-12-05.

| # | Suggestion | Done? | Where, and what it gave |
|---|---|---|---|
| 1 | Hash-based duplicate detection, a constant-time queue, a heap | yes | `lps_planner.pl`: an AVL tree keyed by the sorted state, a two-list queue, pairing heaps. The profile then showed that the time was elsewhere (see the next rows), so this alone gained little |
| 2 | Index the denials by action | yes | `denial_index/2`: applicability denials, positive preconditions and requirements by action name and arity |
| — | *(found while doing 1 and 2)* candidates checked before duplicates were removed | yes | the generator finds each action once per way of meeting its requirements; every copy was applied and checked. Now made unique first |
| — | *(found)* requirements tried in every order | yes | binding an action from its requirements tried every permutation (345,000 redos for gripper with four balls). Now one pass in a fixed order, which also checks the requirements that are already bound: in logistics a package was being flown as an aeroplane until `(airplane ?a)` was checked |
| 3 | Keep positive preconditions in the relaxation | yes | `relaxed_additions/5`, with two exclusions found on the way: an intensional fluent (blocks.lps defines `clear` as `not covered`, which is not monotone in the layers), and a denial with several negated conditions (`or`) |
| — | *(found)* negative and intensional goals made every state a dead end | yes | the relaxation never deletes, so a goal such as `not on(strip-light)` looked unreachable. Such goals now cost nothing and never prune |
| — | *(found)* greedy search lost short paths | yes | greedy search kept the first path to a state, possibly a long one, and `lights-p1` had no plan within ten cycles. It now keeps the shortest path to each state |
| 4 | A* with h_max | yes | `search(astar)`, with re-opening. A test checks that it returns the known shortest plan for all 12 problems where one is known: 12 of 12 |
| 5 | Statistics | yes | `plan_stats/1` in the trace; the `planner:` line of `./lps run`, the second line of `./lps pddl`, the IDE's status line (short form, the whole sentence as its tooltip), and two columns of `pddl_test.pl` |
| 6 | `why_not` names the failed precondition | yes | `lps_explain.pl`, verdict `not_applicable`: the denial, each condition in words with its value (`holding(d) did not hold`), its line, and where the plan put the action if it did |
| 7 | Read `:requirements` | yes | one warning for each requirement that is not supported, with what it is for; a check in `pddl_test.pl` |
| 8 | `logistics-p1`, times in the test, optimality as a test | yes | `logistics-p1` gets a correct plan of 30 steps with greedy search and a horizon of 40 in about three minutes (it did not end in forty minutes before). It is in `pddl_test:main`, not in `quick` |
| 9 | Say when the horizon was probably too short | yes, on the command line | `./lps pddl` prints the horizon it used and suggests twice that |
| 10 | Action costs; derived predicates | **no** | named as the next steps in `docs/user/integrations/pddl.md` (traps) |
| — | The `auto` budget | yes | 1000 states instead of 250, now that a state costs about a millisecond: `gripper-p1` gets its 11-step plan from breadth-first search |

**The results, before and after.**

| Problem | Before | After |
|---|---|---|
| `gripper-p1` (`auto`) | 26 s, 15 steps (greedy, after BFS ran out of budget) | 0.1 s of planning, 11 steps (BFS), the shortest |
| `gripper-p2` (`auto`, horizon 30) | 46 s, 23 steps | 1.2 s, 23 steps |
| `blocks.lps`, greedy / BFS | 0.4 s / 25.5 s | 34 ms / 2.3 s (A*: 1.2 s, 143 states, the shortest) |
| `lights-p1`, greedy | no plan (every state looked like a dead end) | 6 steps, 8 states |
| `logistics-p1` | no end after 40 minutes | greedy: about 3 minutes, 30 steps, valid. A*: no plan in 25 minutes |
| the other ten problems | under 2 s each, mostly start-up | the same plans, each under 60 ms of planning |

**What remains, honestly.** Logistics in three minutes is still three orders of
magnitude slower than a planner made for PDDL. The remaining time is in the
relaxation, which calls the general LPS query engine for each condition of each
candidate action in each layer, against a state kept as a list. A grounded,
compiled representation of a STRIPS-like program for the heuristic would remove
most of it. It is the next step if planning performance matters, and it does not
change the language. Action costs and derived predicates (suggestion 10) are not
done. The timeline still shows every cycle up to `maxTime`.
