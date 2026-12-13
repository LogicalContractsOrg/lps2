# PDDL and LPS

*Kind: migration guide · Audience: planning researchers and PDDL users · Status: current (checked 2026-12-08)*

This guide is for people who write planning domains and problems in PDDL, the
Planning Domain Definition Language, and want to see what LPS, the Logic
Production System, makes of them. We assume that you know PDDL and classical
planning well, and we explain only the LPS side. LPS2 reads a domain and a problem
together and writes one LPS program: each action becomes causal laws for its
effects and denials for its preconditions, `:init` becomes the initial state, and
`:goal` becomes an `achieve`. LPS2's planner, which serves every LPS program that
has an `achieve`, finds the plan, and the ordinary LPS cycle then executes it. The
translation goes one way only; nothing writes an LPS program as PDDL. It covers
the classical, non-numeric part of PDDL 2.1, that is STRIPS with typing, negative
preconditions and ADL, but not numeric fluents, durative actions, derived
predicates, trajectory constraints or preferences (see
[What is not translated](#what-is-not-translated)).

## Contents

- [At a glance](#at-a-glance)
- [A small example](#a-small-example)
- [Try it](#try-it)
- [How PDDL maps to LPS](#how-pddl-maps-to-lps)
- [Differences in meaning](#differences-in-meaning)
- [What is not translated](#what-is-not-translated)
- [How the translation was checked](#how-the-translation-was-checked)
- [The examples](#the-examples)
- [See also](#see-also)

## At a glance

| | |
|---|---|
| Reads | A domain file and a problem file (`.pddl`). Requirements: `:strips`, `:typing`, `:negative-preconditions`, `:disjunctive-preconditions`, `:equality`, `:existential-preconditions`, `:universal-preconditions`, `:quantified-preconditions`, `:conditional-effects`, `:adl` |
| Writes | One LPS program, in LPS's own written form, named after the problem (`hanoi-p2.lps`). From the command line: a sequential plan, one numbered action per line, and the verdict of LPS2's plan simulator |
| Needs | Nothing outside LPS2: neither Logical English nor an outside planner |
| Checked against | Unified Planning 1.3.0's sequential plan validator, which parses the PDDL itself; the optimal plan lengths of Fast Downward 26.6 |
| Result | All 14 example plans valid; A\* search finds the optimal length for 13 of the 14 problems (8 December 2026) |
| Examples | `examples/planning/`: seven domains and fourteen problems |
| Licence | Apache-2.0, with LPS2; `examples/planning/MAKING_OF.md` gives the origin of each PDDL file |

The reader, the simulator and the tests are part of LPS2 (`src/syntax/lps_pddl.pl`)
and open source under the Apache License 2.0. Developer detail, and the record of
each check, is in the translator's [README](https://github.com/LogicalContractsOrg/lps2/blob/main/src/syntax/README_pddl.md).

## A small example

The towers of Hanoi have one action. This domain follows the classic encoding of
planning.domains, except that `smaller` takes its arguments in the opposite order:
`(smaller ?disc ?to)` where the classic file has `(smaller ?to ?disc)`.

<!-- from: examples/planning/hanoi-domain.pddl -->
```lisp
;; Towers of Hanoi, STRIPS.
;; Provenance: the classic encoding used in the IPC tutorials and in
;; planning.domains' `hanoi` domain — https://planning.domains/ — restated here
;; so this repository has no external fetch. Three pegs, N discs, one action.
(define (domain hanoi)
  (:requirements :strips)
  (:predicates (clear ?x) (on ?x ?y) (smaller ?x ?y))

  (:action move
    :parameters (?disc ?from ?to)
    :precondition (and (smaller ?disc ?to) (on ?disc ?from)
                       (clear ?disc) (clear ?to))
    :effect (and (clear ?from) (on ?disc ?to) (not (on ?disc ?from))
                 (not (clear ?to)))))
```

The problem has two discs:

<!-- from: examples/planning/hanoi-p2.pddl -->
```lisp
;; Two discs — 3 moves optimal. Here so there is a hanoi problem that finishes
;; quickly under breadth-first search as well as under the heuristic.
(define (problem hanoi-2)
  (:domain hanoi)
  (:objects peg1 peg2 peg3 d1 d2)
  (:init (smaller d1 peg1) (smaller d1 peg2) (smaller d1 peg3)
         (smaller d2 peg1) (smaller d2 peg2) (smaller d2 peg3)
         (smaller d1 d2)
         (clear peg2) (clear peg3) (clear d1)
         (on d2 peg1) (on d1 d2))
  (:goal (and (on d2 peg3) (on d1 d2))))
```

Opening `hanoi-p2.pddl` gives the following LPS program. LPS2 does not store it,
so this copy was made on 8 December 2026; only the time in its first line changes
from one opening to the next.

```prolog
% Converted from hanoi-domain.pddl + hanoi-p2.pddl by LPS2 on 2026-12-08 00:55.
%
% PDDL: preconditions became denials, effects became causal laws, and the
% problem's :goal became `achieve`. The planner is the one every other LPS
% program uses.

actions move(_,_,_).
fluents clear(_), on(_,_).

smaller(d1, peg1).
smaller(d1, peg2).
smaller(d1, peg3).
smaller(d2, peg1).
smaller(d2, peg2).
smaller(d2, peg3).
smaller(d1, d2).

initially clear(peg2), clear(peg3), clear(d1), on(d2,peg1), on(d1,d2).

move(A,B,C) from T1 to T2 initiates clear(B).
move(A,B,C) from T1 to T2 initiates on(A,C).
move(A,B,C) from T1 to T2 terminates on(A,B).
move(A,B,C) from T1 to T2 terminates clear(C).

false move(A,B,C) from T1 to T2, not smaller(A,C).
false move(A,B,C) from T1 to T2, not on(A,B) at T1.
false move(A,B,C) from T1 to T2, not clear(A) at T1.
false move(A,B,C) from T1 to T2, not clear(C) at T1.

achieve on(d2,peg3), on(d1,d2).

:- lps_engine(planning,[search(auto),horizon(20),max_concurrency(1)]).
maxTime(24).
```

The LPS terms are defined in the [glossary](../reference/glossary.md). Notice five
things:

1. The action schema `move` became an action declaration, and the two
   predicates that its effects change became *fluents*, facts that hold over an
   interval of time.
2. `smaller` occurs in no effect, so it never changes. It became seven
   *timeless clauses*, ordinary Prolog facts outside the state, and the
   precondition on it has no time.
3. Each add effect became a *causal law* with `initiates`, each delete effect one
   with `terminates`. `?disc`, `?from` and `?to` became the variables `A`, `B` and
   `C`, shared by every sentence of the action.
4. Each literal of the precondition became a *denial*, a `false` sentence that
   forbids the action when the literal does not hold in the state at its start
   (`at T1`).
5. The goal became `achieve`, and the last two lines put the program into
   planning mode: one action per cycle, plans of at most 20 cycles, and a run of
   24 cycles.

From the command line the same pair gives the plan, the search that found it, and
the verdict of LPS2's own plan simulator:

```sh
./lps pddl examples/planning/hanoi-domain.pddl examples/planning/hanoi-p2.pddl
```

```
; plan for examples/planning/hanoi-p2.pddl (3 steps)
; plan of 3 steps, by breadth-first search, within its budget; 5 states expanded, 8 generated, 2 ms
0: (move d1 d2 peg2)
1: (move d2 peg1 peg3)
2: (move d1 peg2 d2)
; LPS2 simulator: valid
```

The lines that start with `;` are comments. Without the step numbers, the actions
are a plan file in the usual sequential form (as Fast Downward writes `sas_plan`).
Fast Downward and pyperplan, run optimally on the same two files, return the same
three moves.

In the editor the plan becomes an ordinary LPS run. Step *k* of the plan happens in
cycle *k* + 2, and its preconditions are checked against the state at cycle
*k* + 1, so the three moves are in cycles 2, 3 and 4. Asked why
`move(d2,peg1,peg3)` did not happen at cycle 2, LPS2 answers with a tree that reads
as follows when written out:

```
move(d2,peg1,peg3) did not occur at cycle 2
    it could not happen then: in the state at cycle 1, a constraint on it held
        clear(d2) did not hold
        denial, line 27
    the plan schedules it for cycle 3, as step 1
        for achieve [on(d2,peg3),on(d1,d2)]
```

Line 27 is `false move(A,B,C) from T1 to T2, not clear(A) at T1.`, the denial made
from `(clear ?disc)`: `d1` is still on `d2`.

## Try it

On the hosted service the PDDL reader is open to every visitor, without a sign-in
(see [the ideas you will meet](index.md#the-ideas-you-will-meet)). To run the example:

1. Open <https://lps2.logicalcontracts.com/ide?example=planning/hanoi-p2.pddl>, or
   select **File ▸ Open example from server…**, open the *Planning* folder, and
   select `hanoi-p2.pddl`. The problem says `(:domain hanoi)`, so the server takes
   the file in the same folder that defines `(domain hanoi)`, and the pair opens
   as one program in one tab.
2. Click **Run**. The **Timeline** pane shows the three moves, and the status line
   gives the length of the plan, the search that found it and the number of states
   it examined; hovering over the status line adds the states generated and the
   time.
3. Right-click any move on the timeline. In the box that opens, select **did not
   happen** in the row **and why**, type `move(d2,peg1,peg3)`, type `2` in the
   field **at cycle**, and click **Why not?**.
4. Click `denial, line 27` in the answer. The editor selects that denial in the
   program.
5. Select **View ▸ The original this was converted from** to see the two PDDL
   files, each under a `% ==== name ====` line.

To open files of your own, select **File ▸ Open…** and choose the domain and the
problem together, in one selection. The server does not look at the file names,
and it does not parse the files to sort them: it takes a file for a problem when,
in its lower-cased text, `problem` begins less than 40 characters after an
occurrence of `define`. A comment such as `;; define the problem` in a domain
therefore makes the server take the domain for a problem. It then pairs each
problem with the domain that it names. A domain or a problem opened alone gives a
tab with an error that says which file is missing. The program keeps no link to
the PDDL files: edit the PDDL and open it again to see a change.

On your own installation, `./lps pddl DOMAIN PROBLEM` plans from the command line
and exits with status 1 when it finds no plan or when the simulator rejects the
plan. Warnings about what was not translated go to standard error, before the plan.
Three options set the planner:

| Option | Default | Meaning |
|---|---|---|
| `--horizon N` | 20 | the longest plan, in cycles |
| `--search bfs\|greedy\|astar\|auto` | `auto` | the search (see [The goal and the planner](#the-goal-and-the-planner)) |
| `--max-time N` | horizon + 4 | the length of the run, `maxTime`, which must exceed the plan's length |

### The problem as Logical English

`./lps pddl DOMAIN PROBLEM --le [--out FILE]` writes the domain and the problem
as Logical English for LPS instead of planning. The planner settings become
sentences (`the planning horizon is 24.`), and each place of a sentence is named
by its PDDL type, or by the one-place predicate that types it in the
preconditions (gripper's `(ball ?obj)` gives `*a ball*`). The verbs come from a
*wording file* beside the domain, one line per predicate or action, in the format
of [Drools' wording files](drools.md) (a name, a colon and a template). For
`gripper-domain.pddl`, `gripper-domain.wording` has:

```
at_robby: the robot stands in *a room*
pick: the robot picks up *a ball* in *a room* with *a gripper*
```

and `examples/planning/gripper-p1.le` then says:

```le
when the robot picks up a ball in a room with a gripper
then the ball is carried by the gripper
    and it is not the case that the ball is in the room
    and it is not the case that the gripper is free.
```

A name with a hyphen is written with underscores (`at-robby` is `at_robby`), an
object called `a` is `item_a`, and the type of a typed domain is a text (`hall is
of type "room"`), so that it cannot be read as a variable named after the same
type. Without a wording file the words come from the names. Each example domain
has a wording file. `tools/pddl_le_test.pl` writes the story of every problem
but `logistics-p1`, runs it as Logical English and gives its actions to the same
simulator: on 13 December 2026 all 13 plans were valid, of the same lengths as
the `auto` column of the table in
[How the translation was checked](#how-the-translation-was-checked).

## How PDDL maps to LPS

The examples in the third column are from the programs that LPS2 writes for
`blocks`, `gripper` and `lights` in `examples/planning/`. Some PDDL predicates have
the names of LPS operators, `at` and `in` among them; the program then writes them
in operator form. In `lights`, the predicate `(in ?l ?r)` appears as `B in A`, and
in `gripper`, `(at ?b ?r)` appears as `ball1 at rooma`. Each is still the
predicate of that name, not a time or a list membership.

| PDDL | LPS | Example |
|---|---|---|
| `:requirements` | one warning for each requirement outside the list under [At a glance](#at-a-glance) | |
| `:types`, and the types of `:constants` and `:objects` | a timeless fact `of_type(Object, Type)` for each object and each of its types and supertypes, written only for the types that the program asks about | `of_type(hall, room).` |
| `:predicates`, for a predicate that some effect changes or that `:init` does not mention | a fluent declaration | `fluents handempty, clear(_), holding(_), ontable(_), on(_,_).` |
| `:predicates`, for a predicate that no effect changes and that `:init` mentions | no declaration; its `:init` atoms become timeless facts | `room(rooma).` |
| `(:action a :parameters …)` | an action declaration | `actions 'pick-up'(_), 'put-down'(_), stack(_,_), unstack(_,_).` |
| a typed parameter `?x - room` | a denial: the action cannot take an argument without that type. Left out when every object has the type | `false go(A,B) from T1 to T2, not of_type(A,room).` |
| a parameter of type `(either t1 t2)` | one denial with a test for each type: the argument must have one of them | |
| a literal in `:precondition` | a denial: the action cannot occur when the literal is false at its start | `false 'pick-up'(A) from T1 to T2, not clear(A) at T1.` |
| `(not L)` in `:precondition` | a denial: the action cannot occur when L is true at its start | |
| a precondition on a static predicate | a denial that calls the timeless fact, with no time | `false move(A,B) from T1 to T2, not room(A).` |
| `(or A B)` in `:precondition` | one denial with both negations | `false go(A,B) from T1 to T2, not door(A,B), not door(B,A).` |
| `(= ?x ?y)` | a comparison of the two names | `false go(A,B) from T1 to T2, A==B.` |
| `(exists (?l - lamp) P)` | a variable generated by its type; in a denial, the negation of the conjunction | `false flip(A,B) from T1 to T2, not [of_type(C,lamp),wired(A,C)] at T1.` |
| `(forall (?v - t) P)`, `(imply A B)` | `(not (exists (?v - t) (not P)))`, `(or (not A) B)` | `false 'tidy-up'(A) from T1 to T2, of_type(B,lamp), B in A, on(B) at T1, broken(B).` |
| an add effect | a causal law with `initiates` | `'pick-up'(A) from T1 to T2 initiates holding(A).` |
| a delete effect `(not L)` | a causal law with `terminates` | `'pick-up'(A) from T1 to T2 terminates ontable(A).` |
| `(when C E)`, `(forall (?v - t) E)` in `:effect` | a causal law with conditions, one for each disjunct of C, evaluated in the state at the start of the action | `flip(A,B) from T1 to T2 initiates on(C) if of_type(C,lamp), wired(A,C), not broken(C).` |
| `:init`, the atoms of fluents | `initially` | `initially 'at-robby'(rooma), free(left), free(right), …` |
| `:goal`, a conjunction of literals | `achieve`, with `not F` for a negative literal | `achieve on('desk-lamp'), tidy(study), at(kitchen), not on('strip-light').` |
| `:goal` with `or`, `exists`, `forall` or a static predicate | an *intensional fluent* (one that rules define, and the engine computes) `goal_reached`, one rule per disjunct, and `achieve goal_reached` | `goal_reached at T1 if tidy(kitchen) at T1, not on('ceiling-lamp') at T1.` |
| a name | a Prolog atom in lower case, quoted when it contains a hyphen | `(PICK-UP B)` becomes `'pick-up'(b)` |

A formula is put in disjunctive normal form before it is written, so a large
nested precondition becomes several denials, and a large nested condition of a
`when` several causal laws. In the `exists` row, `not [of_type(C,lamp),wired(A,C)]
at T1` is LPS's negation of a conjunction, evaluated in the state at `T1`; the
time applies to the fluents in the list, and a timeless fact such as `wired` or
`of_type` in it holds at every time. If the domain already has a predicate called
`of_type` or `goal_reached`, the program uses `pddl_of_type` or
`pddl_goal_reached` instead.

### Preconditions become denials

LPS has no guard on an action. What it has is the integrity constraint, a `false`
sentence that says a combination must never hold; one that mentions an action
forbids the action whenever the rest of the sentence holds
([Constraints and preconditions](../reference/lps.md#10-constraints-and-preconditions)).
A PDDL precondition P is therefore written as one denial for each disjunct of
`not P`, each about the state at the start of the action (`at T1`). For a
conjunction of literals that is one denial per literal, as in the Hanoi example.
For `go` in `lights`, whose precondition has an `or` and an `=`:

<!-- from: examples/planning/lights-domain.pddl lines 17-20 -->
```lisp
  (:action go
    :parameters (?from - room ?to - room)
    :precondition (and (at ?from) (not (= ?from ?to))
                       (or (door ?from ?to) (door ?to ?from)))
```

the program has five denials, the last two from the parameter types:

```prolog
false go(A,B) from T1 to T2, not at(A) at T1.
false go(A,B) from T1 to T2, A==B.
false go(A,B) from T1 to T2, not door(A,B), not door(B,A).
false go(A,B) from T1 to T2, not of_type(A,room).
false go(A,B) from T1 to T2, not of_type(B,room).
```

The why-not answer of the editor names one of these denials and the condition in
it that failed.

### Static predicates become timeless facts

Many domains write types as predicates: `gripper` has `(room ?r)`, `(ball ?b)` and
`(gripper ?g)`. A predicate that occurs in `:init` and in no effect can never
change, so the program states its atoms once, as timeless facts, rather than
carrying them in every state the planner builds. Preconditions on it become
denials that call the fact directly, as `not smaller(A,C)` does in the Hanoi
example.

### The goal and the planner

The planner searches the program's own state space: it uses the same causal laws
and denials as the cycle, and hands its plan back to the cycle. With
`max_concurrency(1)` a plan has one action per cycle, which is a sequential plan.
Both heuristics are computed on a relaxed planning graph of unit-cost layers,
built without deletes. The graph keeps every denial whose fluent conditions all
ask for a fluent to be absent, which is how a positive precondition (including an
`or` or `exists` of positive literals) is written, and drops every denial that
asks for a fluent to be present, which is how a negative precondition, or the
`forall` of the `tidy-up` row, is written. A goal atom's cost is the layer at
which it first appears. There are four searches
([Planning](../reference/lps.md#14-planning) in the language reference):

- `bfs`, breadth-first search;
- `greedy`, greedy best-first search on the level-sum heuristic, the sum of the
  goal atoms' costs (the "sum" heuristic of AltAlt, not h<sub>add</sub>, which sums
  over the achievers' preconditions). A state from which the graph cannot reach
  every goal atom is pruned; negative goals and an intensional `goal_reached`
  cost nothing;
- `astar`, A\* search on h<sub>max</sub>, the largest of the goal atoms' costs,
  with re-opening;
- `auto`, the default, which runs breadth-first search for at most 1,000 states
  (the option `nodes(N)` of the `lps_engine` directive) and then switches to
  greedy search.

h<sub>max</sub> stays admissible with these omissions, because dropping deletes and
preconditions only relaxes the problem further, and one layer can apply many
actions at once while a plan applies one per cycle. The exception is a
conditional effect whose condition asks for a fluent to be absent: a layer that
never deletes can contain that fluent when the real state does not, and then
miss the effect. In such a domain A\* can return a longer plan than the shortest.
None of the examples has one: the `when` condition in `lights` tests `broken`,
which is static.

The horizon bounds every search, so "no plan found" means none within the
horizon. `./lps pddl` says which horizon it used and suggests twice that.

## Differences in meaning

Within the subset it reads, the program has the same transitions as the PDDL: an
action is applicable when its precondition holds in the state at its start, a
conditional effect's condition is evaluated in that state, and deletions are
applied before additions, so an atom that one action both deletes and adds is
true afterwards. Negation is negation as failure over the state, which is PDDL's
closed world, and quantifiers range over the problem's objects and the domain's
constants. The differences are these.

- **Plans are bounded and not always optimal.** No search looks beyond the
  horizon. With `auto`, a problem that exhausts the breadth-first budget gets a
  greedy plan: `gripper-p2` gets 23 steps where the optimum is 17, which A\*
  search finds. Choose `bfs` or `astar` when the length matters.
- **Types are checked on action arguments only.** A typed parameter gives a
  denial, and the simulator checks the same. The argument types declared in
  `:predicates` are not checked, in `:init` or anywhere else.
- **Numbers and costs are not part of the program.** The planner minimises the
  number of steps; see [What is not translated](#what-is-not-translated).
- **Names are folded to lower case.** A name with a hyphen is quoted
  (`'pick-up'`); keep the quotes when you edit. If the written form would not
  read back as the same program, the tab shows LPS2's internal form instead,
  with a warning that says so.
- **One action per cycle is a choice.** LPS can do several actions in a cycle; a
  larger `max_concurrency` gives steps that are sets of actions, which are not a
  sequential PDDL plan. `./lps pddl` always uses 1.

## What is not translated

A requirement that the translator does not implement gets one warning that names
it; an unknown requirement gets a warning that it is not known. Then each part
that the requirement brings is reported on its own, and translation goes on
without it:

| Construct | What the translator does | Consequence for the plan |
|---|---|---|
| a numeric condition, `(> (fuel) 0)` | reads it as true | an action may be planned that PDDL forbids |
| a numeric effect, `(increase (total-cost) 1)`; a numeric value in `:init`, `(= (fuel) 3)` | leaves it out | the numbers do not exist in the program |
| `:functions`, `:metric` | ignores the section | `:action-costs` and other metrics are not optimised: the plan has the fewest steps |
| `:derived` | ignores the section | a derived predicate is never true, so an action with it in a positive precondition is never applicable, and one with it negated is never blocked by it |
| `:durative-action` | ignores the section | the action is not in the domain |
| `:constraints` (domain or problem), preferences | ignores them | trajectory constraints and preferences are not enforced |
| any other `:init` entry that is not an atom, such as a timed initial literal | leaves it out | the atom never becomes true |

The simulator reads numeric conditions and effects as the translator does, so a
plan of a domain with such warnings is not checked against them. `./lps pddl`
then says so: its last line reads `; LPS2 simulator: valid only for the part
translated (N warnings above)` rather than `valid`. There is no residue block or
ledger for PDDL: the warnings are the record. In the editor they are at the top of
the program, under `% What did not carry over:`, one line each; on the command
line they go to standard error. Action costs and derived predicates are the next
constructs we expect to add.

## How the translation was checked

`./lps pddl` checks each plan with LPS2's own simulator, `pddl_plan_valid/4`, which
applies the plan to the PDDL formulas directly and never looks at the LPS program.
That check cannot hide a mistake in reading the PDDL text, because the simulator
uses the translator's reader. So on 8 December 2026 the plans of all fourteen
example problems were also checked by two systems with parsers of their own, and
their optimal lengths were computed:

- the sequential plan validator of Unified Planning 1.3.0 accepted every plan,
  `lights` included, and rejected the plans we broke on purpose;
- Fast Downward 26.6 gave the optimal lengths, with A\* and LM-cut for the STRIPS
  problems and with A\* and the blind heuristic for `lights`, whose conditional
  effects LM-cut does not support.

VAL, the community's validator, could not be installed here: it has no binary
release and this machine has no C++ compiler.

The planner's results against those optima, with the horizon that LPS2's test
(`tools/pddl_test.pl`) gives each problem (the editor's default is 20):

### How plans are checked

| Problem | Horizon | `auto` | A\* | Optimal (Fast Downward) |
|---|---|---|---|---|
| `blocks-p1`, `-p2`, `-p3` | 14 | 6, 10, 6 | 6, 10, 6 | 6, 10, 6 |
| `gripper-p1` | 24 | 11 | 11 | 11 |
| `gripper-p2` | 30 | 23 (greedy) | 17 | 17 |
| `hanoi-p2`, `hanoi-p1` | 10, 16 | 3, 7 | 3, 7 | 3, 7 |
| `elevator-p1`, `-p2` | 16, 12 | 7, 4 | 7, 4 | 7, 4 |
| `rover-p1`, `-p2` | 14, 20 | 3, 7 | 3, 7 | 3, 7 |
| `lights-p1`, `-p2` | 10, 8 | 6, 3 | 6, 3 | 6, 3 |
| `logistics-p1` | 40 | 30 (greedy, set by the test) | no plan in 25 minutes | 26 |

Every plan in the table is valid. `auto` finds the optimum for 12 of the 14
problems, and A\* search for 13. Speed is where LPS2's planner is weakest: on
`logistics-p1` greedy search takes about three minutes, where Fast Downward's
optimal search takes 11 seconds of search time and pyperplan's greedy search with h<sub>FF</sub>
0.6 seconds. Most of LPS2's time goes into the heuristic, which evaluates each
condition with the general LPS query engine on an ungrounded program. The test
also runs 17 checks of the translation itself, all passing. The README has the
full record: commands, times and the validation scripts.

## The examples

`examples/planning/` holds seven domains and fourteen problems.

- `blocks` is the 4-operator blocks world of the 2000 International Planning
  Competition (IPC), problems `BLOCKS-4-0`, `BLOCKS-4-1` and `BLOCKS-4-2`.
- `gripper` and `logistics` are the STRIPS domains of IPC 1998, problems
  `strips-gripper-x-1`, `strips-gripper-x-2` and `strips-log-x-1`.
- These were copied unchanged from the collection `potassco/pddl-instances`.
- `hanoi`, `elevator` (a reduced Miconic) and `rover` (a reduced Rovers) were
  restated from well-known domains, with new problems.
- `lights` was written for LPS2, to exercise typing, `or`, quantifiers,
  conditional effects, and negative and disjunctive goals.

`MAKING_OF.md` in that folder gives each file's origin. The folder's one LPS
file, `goat_two_laws.pl`, is a test of the planner, not a translation.

## See also

- PDDL: [planning.wiki](https://planning.wiki/), a guide and reference by
  version; [the International Planning Competition](https://www.icaps-conference.org/competitions/);
  [Fast Downward](https://www.fast-downward.org/),
  [Unified Planning](https://github.com/aiplan4eu/unified-planning) and
  [pyperplan](https://github.com/aibasel/pyperplan), used for the checks;
  [VAL](https://github.com/KCL-Planning/VAL).
- In this documentation: [Planning](../reference/lps.md#14-planning) and
  [Constraints and preconditions](../reference/lps.md#10-constraints-and-preconditions)
  in the language reference; [Planning: `achieve`](../tutorials/lps-tutorial.md#10-planning-achieve)
  in the tutorial; [Asking why](../guide/ide.md#asking-why) and
  [the menus](../guide/ide.md#the-menus) in the guide to the editor; the
  [glossary](../reference/glossary.md); [Other systems and LPS](index.md).
- [PDDL, inside](../overview/introducing-lps2-technical.md#12-pddl-inside), in
  *LPS2 in detail*: how the translator and its check were built.
