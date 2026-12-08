# PDDL and LPS

*Kind: migration guide · Audience: planning researchers and PDDL users · Status: current (checked 2026-12-08)*

This guide is for people who write planning domains and problems in PDDL, the
Planning Domain Definition Language, and want to see what LPS, the Logic
Production System, makes of them. We assume that you know PDDL and classical
planning well, and we explain only the LPS side. LPS2 reads a domain and a problem
together and writes one LPS program: each action becomes causal laws for its
effects and denials for its preconditions, `:init` becomes the initial state, and
`:goal` becomes an `achieve` that LPS2's own planner solves. The planner is not
specific to PDDL: it is the one that every LPS program with an `achieve` uses, and
the plan it finds is carried out, monitored and explained by the ordinary LPS
cycle. The translation goes one way only; nothing writes an LPS program as PDDL.
It covers STRIPS and ADL, but not numeric fluents, durative actions, derived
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
| Writes | One LPS program, in LPS's own written form, named after the problem (`hanoi-p2.lps`); from the command line, a plan in the plan format of the International Planning Competition (IPC), followed by the simulator's verdict |
| Needs | Nothing outside LPS2: neither Logical English nor an outside planner |
| Checked against | A plan simulator in LPS2 that applies each plan to the PDDL definitions, not to the LPS program; for the twelve STRIPS problems, pyperplan 2.1, which parses and grounds the files itself |
| Result | All 14 example problems get a plan that both checks accept. A\* search finds a shortest plan for all 13 problems whose shortest length is known (8 December 2026) |
| Examples | `examples/planning/`: seven domains and fourteen problems |
| Licence | No LPS program is stored: LPS2 writes it each time a problem is opened. The PDDL examples are published with LPS2 (Apache-2.0); `examples/planning/MAKING_OF.md` gives the origin of each file |

The reader, the simulator and the tests are part of LPS2 (`src/syntax/lps_pddl.pl`)
and open source under the Apache License 2.0. Developer detail is in the
translator's [README](../../../src/syntax/README_pddl.md).

## A small example

The towers of Hanoi have one action. This is the domain, restated from the
classic encoding of planning.domains:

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

and this is a problem with two discs, whose shortest plan has 2² − 1 = 3 moves:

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

Opening `hanoi-p2.pddl` gives the following LPS program. LPS2 writes it on each
opening and does not store it, so this copy was made on 8 December 2026; only the
time in its first line changes from one opening to the next.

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

Each part of the domain and problem has a counterpart here (the LPS terms are
defined in the [glossary](../reference/glossary.md)):

1. The action schema `move` became an action declaration, and the two
   predicates that its effects change became *fluents*, facts that hold over an
   interval of time.
2. `smaller` occurs in no effect, so it never changes. It became seven
   *timeless clauses*, ordinary Prolog facts outside the state, and the
   precondition that uses it asks about it without a time.
3. Each literal of the effect became a *causal law*: `initiates` for an add
   effect, `terminates` for a delete effect. `?disc`, `?from` and `?to` became
   the variables `A`, `B` and `C`, shared by every sentence of the action.
4. Each literal of the precondition became a *denial*, a `false` sentence that
   forbids the action when the literal does not hold in the state at its start
   (`at T1`).
5. The conjunctive goal became `achieve`, and the last two lines put the
   program into planning mode with one action per cycle, a horizon of 20
   cycles, and a run of 24 cycles.

On the command line the same pair gives a plan in the IPC format, with the
search that found it and the simulator's verdict:

```sh
./lps pddl examples/planning/hanoi-domain.pddl examples/planning/hanoi-p2.pddl
```

```
; plan for examples/planning/hanoi-p2.pddl (3 steps)
; plan of 3 steps, by breadth-first search, within its budget; 5 states expanded, 8 generated, 4 ms
0: (move d1 d2 peg2)
1: (move d2 peg1 peg3)
2: (move d1 peg2 d2)
; VALIDATION: valid
```

pyperplan 2.1, run with breadth-first search on the same two files, returns the
same three moves. In the editor the plan runs as an ordinary LPS run, one move in
each of cycles 2, 3 and 4, and you can ask why an action did not occur. Asked why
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
from `(clear ?disc)`: `d1` is still on `d2`. Steps are numbered from 0, as in the
plan above.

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
3. Right-click a move on the timeline. In the box that opens, select **did not
   happen** in the row **and why**, type `move(d2,peg1,peg3)`, type `2` in the
   field **at cycle**, and click **Why not?**.
4. Click `denial, line 27` in the answer. The editor selects that denial in the
   program.
5. Select **View ▸ The original this was converted from** to see the two PDDL
   files, each under a `% ==== name ====` line.

To open files of your own, select **File ▸ Open…** and choose the domain and the
problem together, in one selection. The server recognises each file by its
text, not its name: a file is taken for a problem when the word `problem` comes within a
few characters after `define`, anywhere in the file, comments included. It then
pairs each problem with the domain that it names. A domain or a problem opened
alone gives a tab with an error that says which file is missing. Once converted,
the program has no link to the PDDL files: edit the PDDL and open it again to see
a change.

On your own installation, `./lps pddl DOMAIN PROBLEM` plans from the command line
and exits with status 1 when it finds no plan or when the simulator rejects the
plan. Warnings about what was not translated go to standard error, before the plan.
Three options set the planner:

| Option | Default | Meaning |
|---|---|---|
| `--horizon N` | 20 | the longest plan, in cycles |
| `--search bfs\|greedy\|astar\|auto` | `auto` | the search (see [The goal and the planner](#the-goal-and-the-planner)) |
| `--max-time N` | horizon + 4 | the length of the run, `maxTime`, which must exceed the plan's length |

## How PDDL maps to LPS

The examples in the third column are from the programs that LPS2 writes for
`blocks`, `gripper` and `lights` in `examples/planning/`.

| PDDL | LPS | Example |
|---|---|---|
| `:requirements` | one warning for each requirement outside the list under [At a glance](#at-a-glance) | |
| `:types`, and the types of `:constants` and `:objects` | a timeless fact `of_type(Object, Type)` for each object and each of its types and supertypes, written only for the types that the program asks about | `of_type(hall, room).` |
| a parameter of type `(either t1 t2)` | one denial with a test for each type: the argument must have one of them | |
| `:predicates`, for a predicate that some effect changes or that `:init` does not mention | a fluent declaration | `fluents handempty, clear(_), holding(_), ontable(_), on(_,_).` |
| `:predicates`, for a predicate that no effect changes and that `:init` mentions | no declaration; its `:init` atoms become timeless facts | `room(rooma).` |
| `(:action a :parameters …)` | an action declaration | `actions 'pick-up'(_), 'put-down'(_), stack(_,_), unstack(_,_).` |
| a typed parameter `?x - room` | a denial: the action cannot take an argument without that type. Left out when every object has the type | `false go(A,B) from T1 to T2, not of_type(A,room).` |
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
`when` several causal laws. If the domain already has a predicate called `of_type`
or `goal_reached`, the program uses `pddl_of_type` or `pddl_goal_reached` instead.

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

Because an LPS author who writes a precondition by hand writes the same sentence,
a translated program explains a refused action as every other LPS program does,
naming the denial and the condition that failed.

### Static predicates become timeless facts

Many domains write types as predicates: `gripper` has `(room ?r)`, `(ball ?b)` and
`(gripper ?g)`. A predicate that occurs in `:init` and in no effect can never
change, so the program states its atoms once, as timeless facts, rather than
carrying them in every state the planner builds. Preconditions on it become
denials that call the fact directly, as `not smaller(A,C)` does in the Hanoi
example.

### The goal and the planner

The planner works on the program, not on the PDDL: it uses the same causal laws
and denials as the ordinary cycle, and its plan is handed back to the cycle, which
carries it out with the ordinary checks. With `max_concurrency(1)` a plan has one
action per cycle, which is a sequential PDDL plan. There are four searches
([Planning](../reference/lps.md#14-planning) in the language reference):

- `bfs`, breadth-first search, which returns a shortest plan within the horizon;
- `greedy`, greedy best-first search on h<sub>add</sub> computed from the layers
  of the delete relaxation (the sum, over the goal atoms, of the layer at which
  each first appears). The relaxation keeps the positive preconditions that
  are not part of an `or`, and ignores negative ones; a state from which it cannot reach the goal is pruned; negative
  goals and an intensional `goal_reached` cost nothing;
- `astar`, A\* search on h<sub>max</sub> (the layer at which the last goal atom is
  reached), which is admissible here, so the plan is a shortest one; states are
  re-opened when a shorter path to them is found;
- `auto`, the default, which runs breadth-first search for at most 1,000
  expanded states (the option `nodes(N)` of the `lps_engine` directive) and then
  switches to greedy search.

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

- **Plans are bounded and not always shortest.** No search looks beyond the
  horizon. With `auto`, a problem that exhausts the breadth-first budget gets a
  greedy plan: `gripper-p2` gets 23 steps where the shortest has 17, which A\*
  search finds. Choose `bfs` or `astar` when the length matters.
- **Types are checked on action arguments only.** A typed parameter gives a
  denial, and the simulator checks the same. The argument types declared in
  `:predicates` are not checked, in `:init` or anywhere else.
- **Numbers and costs are not part of the program.** The planner minimises the
  number of steps; see [What is not translated](#what-is-not-translated) for what
  happens to numeric conditions, effects and `:metric`.
- **Names are folded to lower case.** PDDL is not case sensitive, so nothing is
  lost, but the program's atoms are lower case, and a name with a hyphen is
  quoted (`'pick-up'`); keep the quotes when you edit. A predicate whose name is
  an LPS operator is written in operator form: gripper's `(at ?b ?r)` appears as
  `ball1 at rooma` and is still the fluent `at/2`, not a time. If the written form
  would not read back as the same program, the tab shows LPS2's internal form
  instead, with a warning that says so.
- **One action per cycle is a choice.** LPS can do several actions in a cycle; a
  larger `max_concurrency` gives steps that are sets of actions, which are not a
  sequential PDDL plan. `./lps pddl` always uses 1.

## What is not translated

The translator reads PDDL 1.2 with ADL. A requirement it does not implement gets
one warning that names it and what it is for; an unknown requirement gets a
warning that it is not known. Then each part that the requirement brings is
reported on its own:

| Construct | What the translator does |
|---|---|
| `:functions`, `:durative-action`, `:derived`, `:constraints` in the domain; `:metric`, `:constraints` in the problem | a warning, and the section is ignored |
| a numeric effect, `(increase (total-cost) 1)` | a warning, and the effect is ignored |
| a numeric condition, `(> (fuel) 0)` | a warning, and the condition is read as true |
| a numeric value in `:init`, `(= (fuel) 3)` | a warning, and the value is left out |
| any other `:init` entry that is not an atom, such as a timed initial literal | a warning, and the entry is left out |
| `:action-costs` | a warning; the plan has the fewest steps, not the least cost |

So a domain whose plans depend on numbers gets plans that ignore them. There is no
residue block and no ledger for PDDL: the warnings are the record. In the editor
they are at the top of the program, under `% What did not carry over:`, one line
each; on the command line they go to standard error. Action costs and derived
predicates are the next constructs we expect to add.

## How the translation was checked

Every plan is checked by a simulator, `pddl_plan_valid/4`, that applies the plan
to the PDDL: it evaluates each precondition, conditional effect and the goal
directly on the PDDL formulas (`and`, `or`, `not`, `imply`, `exists`, `forall`,
`=`, parameter types), and never looks at the LPS program. A mistake in the
translation of an action therefore cannot hide in the check. The simulator is in
the same module as the translator, however, and reads the files with the same
reader (`pddl_read/2`, `pddl_domain/2`, `pddl_problem/2`), so a mistake in reading
PDDL text would reach both; the simulator also reads a numeric condition as true,
as the translator does. The plans of the twelve STRIPS problems were therefore
also checked with pyperplan 2.1, which has its own parser and grounding: each
plan's actions were applied in turn to pyperplan's grounded task, every action
was applicable, and every plan reached the goal. pyperplan cannot read the ADL of `lights`, so those two plans have only the
first check.

### How plans are checked

The figures below are from `tools/pddl_test.pl` on 8 December 2026 (LPS2 with the
planner of 5 December 2026, SWI-Prolog 10.1.12 on Linux), with pyperplan 2.1 on
Python 3.13. The shortest lengths are pyperplan's breadth-first plans for the
STRIPS problems, which for Hanoi are 2ⁿ − 1; for `lights` they come from LPS2's own
breadth-first search, so they are not independent.

| Problem | Horizon | `auto`: steps (search) | Shortest | A\*: steps | Both checks |
|---|---|---|---|---|---|
| `blocks-p1` | 14 | 6 (bfs) | 6 | 6 | valid |
| `blocks-p2` | 14 | 10 (bfs) | 10 | 10 | valid |
| `blocks-p3` | 14 | 6 (bfs) | 6 | 6 | valid |
| `gripper-p1` | 24 | 11 (bfs) | 11 | 11 | valid |
| `gripper-p2` | 30 | 23 (greedy) | 17 | 17 | valid |
| `hanoi-p2` | 10 | 3 (bfs) | 3 | 3 | valid |
| `hanoi-p1` | 16 | 7 (bfs) | 7 | 7 | valid |
| `elevator-p1` | 16 | 7 (bfs) | 7 | 7 | valid |
| `elevator-p2` | 12 | 4 (bfs) | 4 | 4 | valid |
| `rover-p1` | 14 | 3 (bfs) | 3 | 3 | valid |
| `rover-p2` | 20 | 7 (bfs) | 7 | 7 | valid |
| `lights-p1` | 10 | 6 (bfs) | 6 | 6 | valid (simulator only) |
| `lights-p2` | 8 | 3 (bfs) | 3 | 3 | valid (simulator only) |
| `logistics-p1` | 40 | 30 (greedy, set by the test) | unknown | no plan in 25 minutes | valid |

All fourteen problems get a plan that the checks accept. Of the thirteen problems
whose shortest plan is known, `auto` finds a shortest plan for twelve, and A\*
search for all thirteen; the test fails if A\* search returns a longer plan for
any of the twelve it lists, and `gripper-p2`'s A\* run was made by hand
(`--search astar --horizon 30`). The test also runs 17 checks of the translation
itself, one for each construct beyond STRIPS, for the refusal of numeric fluents
and for the why-not explanation; all 17 pass.

Each of the thirteen smaller problems is planned in about two seconds or less
(`gripper-p2` with `auto` is the slowest; with A\* search it takes 9.7 seconds),
and eleven of them in less than 0.1 second. `logistics-p1` is the exception:
greedy search, which the test sets for it, finds a plan of 30 steps in about three
minutes (180 seconds of planning in the test, 185 in a second run), while pyperplan's
greedy best-first search with the h<sub>FF</sub> heuristic finds one of 26 steps in
0.6 seconds. A\* search found no plan in 25 minutes (5 December 2026), and
pyperplan's A\* search with LM-cut did not finish in ten minutes either, so the
shortest plan of `logistics-p1` is not known. The time of LPS2's planner goes
mostly into the heuristic, which evaluates each condition with the general LPS
query engine on an ungrounded program; a planner built for PDDL grounds the task
first.

## The examples

`examples/planning/` holds seven domains and fourteen problems: `blocks`,
`gripper` and `logistics` are competition instances copied unchanged from the
collection `potassco/pddl-instances`; `hanoi`, `elevator` (a reduced Miconic) and
`rover` (a reduced Rovers) were restated from well-known domains, with new
problems; `lights` was written for LPS2 to exercise typing, `or`, quantifiers,
conditional effects, and negative and disjunctive goals. `MAKING_OF.md` in that
folder gives each file's origin. No program translated from PDDL is stored
there, because LPS2 writes it when a problem is opened; the folder's one LPS
file, `goat_two_laws.pl`, is a test of the planner.

## See also

- PDDL: [planning.wiki](https://planning.wiki/), a guide and reference by
  version; [the International Planning Competition](https://www.icaps-conference.org/competitions/),
  where the benchmark domains come from; [pyperplan](https://github.com/aibasel/pyperplan),
  the planner used for the cross-check; [VAL](https://github.com/KCL-Planning/VAL),
  the community's plan validator, which was not used here.
- In this documentation: [Planning](../reference/lps.md#14-planning) and
  [Constraints and preconditions](../reference/lps.md#10-constraints-and-preconditions)
  in the language reference; [Planning: `achieve`](../tutorials/lps-tutorial.md#10-planning-achieve)
  in the tutorial; [Asking why](../guide/ide.md#asking-why) and
  [the menus](../guide/ide.md#the-menus) in the guide to the editor; the
  [glossary](../reference/glossary.md); [Other systems and LPS](index.md).
- [PDDL, inside](../overview/introducing-lps2-technical.md#12-pddl-inside), in
  *LPS2 in detail*: how the translator and its check were built.
