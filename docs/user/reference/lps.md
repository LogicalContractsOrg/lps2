# The LPS language: a reference

*Kind: reference · Audience: users, developers, the assistant (read by lps_assistant.pl) · Status: current (2026-09-29)*

This document describes everything that you can write in an LPS (Logic
Production Systems) program, one construct at a time: the declarations, the
rules, the vocabulary that the engine provides, how a program says how it is to
be drawn, and what a program can use from Prolog.

The language described is the one you type into a `.lps` file or a `.pl` file.
The earlier implementation of LPS accepts the same language, so programs written
for it run here unchanged.

Two terms are used throughout:

- The **written form** is the text that you type. This document is about the
  written form.
- The **internal form** is what the system turns the written form into before
  the engine runs the program. You never have to write it yourself, but you can
  look at it (see §20), and error messages sometimes quote it.

Related documents:

- [`lps-tutorial.md`](../tutorials/lps-tutorial.md) shows full programs, step by step.
- [`glossary.md`](glossary.md) defines the terms of this document and of the
  other documents.
- [`le-for-lps.md`](le-for-lps.md) describes Logical
  English, another written form that the system turns into the same internal
  form.
- [`ide.md`](../guide/ide.md) describes the editor.

---

## Table of contents

- [1. What a program is](#1-what-a-program-is)
- [2. Files and forms](#2-files-and-forms)
- [3. Declarations](#3-declarations)
- [3a. Defaults](#3a-defaults)
- [4. The initial state](#4-the-initial-state)
- [5. Causal laws](#5-causal-laws)
- [6. Reactive rules](#6-reactive-rules)
- [7. Composite events](#7-composite-events)
- [8. Intensional fluents](#8-intensional-fluents)
- [9. Timeless clauses](#9-timeless-clauses)
- [10. Constraints and preconditions](#10-constraints-and-preconditions)
- [11. Literals and their times](#11-literals-and-their-times)
- [12. Changing the state directly](#12-changing-the-state-directly)
- [13. Observations](#13-observations)
- [13a. How a program runs, step by step](#13a-how-a-program-runs-step-by-step)
- [14. Planning](#14-planning)
- [15. Settings](#15-settings)
- [16. Vocabulary the engine provides](#16-vocabulary-the-engine-provides)
- [17. Access to Prolog](#17-access-to-prolog)
- [18. Saying how a program should be drawn: `display/2`](#18-saying-how-a-program-should-be-drawn-display2)
- [18a. Three dimensions: `display3d/2`](#18a-three-dimensions-display3d2)
- [18b. The mouse as an input](#18b-the-mouse-as-an-input)
- [19. The operator table](#19-the-operator-table)
- [20. Running a program](#20-running-a-program)
- [21. Further reading](#21-further-reading)

---

## 1. What a program is

An LPS program describes something whose behaviour is a sequence of **states**,
with **events** between the states. Examples are an agent, a simulated world, a
contract and a machine.

The engine repeats one cycle. In each cycle it:

1. collects the events that occurred since the previous cycle;
2. applies the effects of those events to the state, using the **causal
   laws** (§5);
3. finds the **reactive rules** (§6) whose conditions are true in the new
   state, and adds their conclusions to the goals it already has;
4. works on each goal, starting with the goals from earlier cycles, and turns
   each goal into actions through **composite events** (§7), **intensional
   fluents** (§8) and ordinary **Prolog clauses** (§9);
5. selects each action when it reaches it, unless a **constraint** (§10)
   prevents the action. A prevented action is retried in a later cycle if its
   time allows. The selected actions become the events of the next cycle.

§13a describes the full cycle with an example: the order of the steps, which
goal comes first, when an action is postponed, and when the run fails.

Time is a cycle counter: 1, 2, 3, and so on. A **fluent** is true *at* an
instant. An **event** or an **action** occurs *from* one instant *to* a
later instant. Almost all of this document is about how to say which
fluents are true at which time, and which events occur from which time to which
time.

This is a full program:

```prolog
maxTime(6).

fluents  light(_).
actions  switch(_).

initially light(off).

switch(New) initiates light(New).
switch(_)   terminates light(Old) if light(Old) at _.

if   light(off) at T
then switch(on) from T to T2.
```

To run the program, use `./lps run tiny.lps`.

## 2. Files and forms

| Extension | What it contains | Read by |
|---|---|---|
| `.lps` | the written form that this document describes | the translator |
| `.pl` | the same written form; the examples of LPS1 use it | the translator |
| `.le` | Logical English — see [`le-for-lps.md`](le-for-lps.md) | LE2, which makes the internal form |
| `_.P` | the internal form, as the translator of LPS1 makes it | read directly |
| `.lpsw` | the internal form; from now on, the preferred extension for it | read directly |
| `.ni`, `.inform` | Inform 7 statements, changed into a Logical English story | `src/syntax/lps_inform.pl`, then LE2 |

A `.le` document and a `.lps` file of the same name next to it are **one
program**. The system translates the two files together, the `.le` document
first. The `.lps` part is the **companion file**: it holds the parts that are
not English, in the written form of this document, such as `display/2` clauses
and Prolog helpers.

A file in the written form **is a Prolog file**. The Prolog predicate
`read_term/3` reads it, with the operators of §19 available. Each clause in the
file is an LPS construct or an ordinary Prolog clause, and the two kinds can be
mixed freely. Comments are Prolog comments: `%` to the end of the line, or
`/* … */` for a block.

The translator reads the file **once, from top to bottom**, so the order of the
file matters. A bare `f(x)` in a rule can be a fluent or an event, and what the
file said about `f/1` before that rule decides which (§3). Declare a predicate
before you use it.

## 3. Declarations

```prolog
fluents        loc(_, _), balance(_, _).
events         payment(_, _).
actions        row(_, _), transport(_, _, _).
prolog_events  tick(_).
unserializable send(_, _).
```

| Declaration | Meaning |
|---|---|
| `fluents F1, F2, …` | these are fluents: they *are true at* instants, and causal laws change them |
| `events E1, …` | these occur, and they come from outside the program (§13); the program does not select them |
| `actions A1, …` | these occur, and the program *selects* them when it changes goals into actions |
| `prolog_events E1, …` | events whose occurrence a call to Prolog decides; the engine does not decide it |
| `unserializable A1, …` | actions whose effects the engine calculates together, all from the state before it applied the actions of the cycle (see the text below) |

The arguments in a declaration are placeholders: `fluents loc(_, _)` declares
`loc/2`, and the underscores have no other meaning. One declaration can list
many templates, separated by commas, and the same declaration can occur more
than once.

**`unserializable`.** By default, the engine applies the actions of one cycle
one at a time, so two `updates` of the same fluent in one cycle see each
other's results. For the actions declared `unserializable`, the engine
calculates all the effects together, before it applies the other actions.

Declarations are **advisory, not obligatory**. A program with no declarations
still runs, because the translator infers the kind of each predicate from its
first use: `f at T` makes `f` a fluent, and `f from T1 to T2` makes `f` an
event. Declaring is still better: the translator checks the declarations, they
show a reader what the program means, and with them the program does not depend
on the order of the file.

You can also give a default value to a fluent, with `defaults/1` (§3a).

## 3a. Defaults

A fluent whose last argument is a value, such as a balance or an owner, can be
given a default: the value it has for each key that has no stored fact.

```prolog
fluents  balance(_, _).
defaults([balance(_, 0)]).
```

`defaults/1` is an LPS2 declaration; LPS1 does not have it. It is an ordinary
fact holding a list, with one term for each fluent, and the last argument of
each term is that fluent's default. Logical English writes the same thing as
`; 0 by default`.

- When the key is given, the fluent has its stored value, or else the default:
  for an account that the program never mentions, `balance(carol, B) at T`
  gives `B = 0`. The engine never stores the default, so the state and the
  trace show only the stored entries.
- When the key is left open (a variable), the engine gives only the stored
  entries.
- So `not balance(carol, _) at T` fails, because carol has a balance.
- An `updates` law uses the default as the old value of a key with nothing
  stored, so `deposit(P, A) updates Old to New in balance(P, Old) if New is Old + A`
  credits a new account without initiating it first. In such a law, the engine
  first evaluates the conditions that do not mention the old value, so that
  those conditions can settle which key is meant; it updates each distinct key
  once.
- `why(holds(balance(carol, 0)), T)` answers *(the default: no entry was
  stored)*, and the editor's timeline shows one *every other: …* line for each
  default.

A program without `defaults/1` runs exactly as before.

## 4. The initial state

```prolog
initially loc(wolf, south), loc(goat, south), loc(farmer, south).
```

The initial state is a list of the fluents that are true at time 1, separated by
commas. The engine treats the state as complete, so a fluent that is not in the
list is false.

## 5. Causal laws

A causal law says what an event does to the state.

```prolog
Event initiates Fluent.
Event terminates Fluent.
Event updates Old to New in Fluent.

Event initiates Fluent if Conditions.
Event terminates Fluent if Conditions.
Event updates Old to New in Fluent if Conditions.
```

For example:

```prolog
switch(Person, Place, New) initiates light(Place, New).
switch(Person, Place, New) terminates light(Place, Old) if light(Place, Old) at _.

transfer(From, To, Amount) updates B1 to B2 in balance(From, B1)
    if B2 is B1 - Amount.

row(L1, L2) updates L1 to L2 in loc(farmer, L1).
```

`updates Old to New in F` does the work of a `terminates` and an `initiates`
on the same fluent. Use `updates` where you can: it says that the fluent
*changes its value*, not that one fluent disappears and another appears, and
the planner (§14) can use this difference.

The engine examines the conditions of a causal law **in the state from which
the event started**. A law with no conditions applies each time that its event
occurs.

## 6. Reactive rules

A reactive rule says: each time that this occurs, make that true.

```prolog
if   Antecedent
then Consequent.
```

The antecedent, after `if`, is a sequence of literals. A literal is one
statement with a time (§11): a fluent that is true, or an event that occurred.
The consequent, after `then`, is a sequence of actions, composite events and
fluent conditions that the engine must make true.

```prolog
if   light(Place, on) at T1, not location(dad, Place) at T1
then goto(dad, Place) from T2 to T3.

if   loc(Object, south) at T, Object \= farmer
then makeLoc(Object, north) from T to T2.

if   payment_due(Party, Amount) at T
then pay(Party, Amount) from T to T2, notify(Party) from T2 to T3.
```

A reactive rule is a **standing goal**, not an instruction that runs once and is
then complete. When a rule fires, the engine keeps its consequent as an open
goal until the goal is achieved or becomes impossible. The times in the
consequent say *when the actions can occur*, not when they must occur.

The time of the consequent can be written in two ways that behave very
differently. In `then a from T2 to T3` the times are new names, so the action
can occur in any cycle, and the engine does it in the first cycle that allows
it. In `then a from T to T2`, `T` is the time of the antecedent, so the action
must occur in the cycle in which the rule fired; if a constraint prevents it in
that cycle, the goal cannot be achieved and the run fails. §13a shows both.

A rule fires again in each cycle in which its antecedent is true. Once the
engine has made a goal, it keeps working on it even after the antecedent stops
being true.

A rule can also have an explicit priority. In the internal form, you write the
priority as `reactive_rule(Antecedent, Consequent, Priority)`. The written form
has no notation for a priority.

## 7. Composite events

A composite event is a named event defined as a sequence of other events, so
that one name stands for many occurrences. It is the language's equivalent of a
subroutine.

```prolog
makeLoc(Object, Location) from T1 to T3
    if  loc(Object, L2) at T1,
        row(L2, Location) from T2 to T3.

dealWithGoat(L1, L2) from T1 to T2
    if  makeLoc(goat, L2) from T1 to T2.
```

The head, before `if`, is an event: a declaration says so, or its explicit
`from … to …` shows it. The body, after `if`, is a sequence. A composite event
can be defined in terms of other composite events.

A composite event with more than one defining clause is a real choice: the
engine tries the clauses in file order, and if one does not succeed, it goes
back and tries the next.

If the head has no interval, the engine gives it the interval of the body, so
`makeLoc(O, L) if …` takes exactly as much time as its body.

## 8. Intensional fluents

An intensional fluent is a fluent that the engine *calculates* from the state
instead of storing it.

```prolog
total_due(Party, Total) at T
    if  findall(A, owes(Party, A) at T, As),
        sum_list(As, Total).

adjacent(X, Y) at _ if next_to(X, Y).
```

The head is a fluent. The engine evaluates the body again each time the fluent
is queried. Intensional fluents are never initiated or terminated: they follow
from whatever the stored state is.

The engine reads the body of an intensional fluent at **one instant**. A literal
in the body that does not give its own time is at the instant of the head.

## 9. Timeless clauses

A timeless clause is an ordinary Prolog clause, with no relation to time.

```prolog
locationXY(livingroom, 0, 0).
locationXY(kitchen, 150, 0).

destructive(delete_file(_)).
beats(rock, scissors).
beats(scissors, paper).

pixels(X, Y, CX, CY) :- CX is X * 20 + 10, CY is Y * 20 + 10.
```

Timeless clauses say what things *mean*, not what occurs or what is required.
A timeless clause can be called from anywhere: the body of a rule, the
condition of a causal law, or a `display/2` clause.

In a program translated from Logical English, the rules of a timeless relation
are written in the internal form as `l_timeless/2`, and its facts as ordinary
Prolog facts. The engine answers such a relation as part of the program, from
its rules and facts: a question that they do not match fails, and a negated
question (`it is not the case that …`) is the negation of that answer. The
engine never calls a Prolog predicate of the same name.

## 10. Constraints and preconditions

```prolog
false Conditions.
```

A `false` sentence says that its conditions must never all be true at the same
time. The one construct has several meanings, and what the conditions mention
decides which applies.

**A constraint on states.** When the sentence mentions no action, it constrains
states.

```prolog
false balance(Account, B) at _, B < 0.
```

**A precondition.** When the sentence mentions an action, it prevents that
action under those conditions.

```prolog
false goto(dad, Place1), goto(dad, Place2), Place1 \= Place2.
false pay(P, A), not has_funds(P, A).
```

**A constraint on the result of an action.** When the fluents are read at the
action's *end* time, the constraint is about the state that the action will
produce, not the state from which it starts.

```prolog
false loc(goat, L) at T, loc(wolf, L) at T, not loc(farmer, L) at T, row(_, _) to T.
```

`row(_, _) to T` means "a crossing that ends at T", and the state at T is the
state that the crossing will produce, so the sentence rejects the crossing
before it occurs. This is how the language itself says "look one step ahead";
the planner (§14) uses the same method.

An action that a constraint prevents is not an error. The engine goes back and
looks for another way to achieve the goal: another definition of a composite
event, or the same action in a later cycle if the goal's times allow one. When
there is no other way, the goal fails, and a goal from a reactive rule then
makes the whole run fail (§13a). To find which sentence prevented the action,
ask:

```sh
./lps explain PROGRAM --ask "why_not(happened(A), T)"
```

**The engine also checks observations.** A precondition applies to events that
come from outside (§13) as well as to the actions that the program selects. If
the conditions of a precondition are true in the state in which observed events
arrive, the engine **refuses** those events and they do not occur. Nor do the
other events observed for the same cycle, because the engine refuses all the
observations of one cycle together. The engine records the refusal:
`why_not(happened(E), T)` answers `refused_by_constraint`, with the sentence and
the values that made it true, and the editor's timeline shows the refused event
struck through. In a program that models a contract, a refused event is a call
that reverts.

```prolog
false withdraw(P, A), balance(P, B), A > B.

observe withdraw(alice, 10) from 1 to 2.    % refused if alice holds less than 10
```

## 11. Literals and their times

Each literal in the body of a rule has a time, either written or taken from its
position.

| Written | Meaning | Internal form |
|---|---|---|
| `F at T` | fluent `F` is true at instant `T` | `holds(F, T)` |
| `F` (a declared fluent) | is true at the instant of the clause around it | `holds(F, T)` |
| `E from T1 to T2` | event `E` occupies that interval | `happens(E, T1, T2)` |
| `E to T2` | … ends at `T2`, the start has no limit | `happens(E, _, T2)` |
| `E from T1` | … starts at `T1` | `happens(E, T1, _)` |
| `E during [T1, T2]` | … at some time in that interval | `happens(E, T1, T2)` |
| `E` (a declared event or action) | occupies the interval of the clause around it | `happens(E, T1, T2)` |
| `not F at T` | `F` is not true at `T` | `holds(not F, T)` |
| `not (Sequence)` | the sequence cannot be true | `holds(not …, T)` |
| `findall(X, Conds, L)` | collect values from the state at one instant | `holds(findall(…), T)` |
| `if C then A else B` | a condition with two alternatives in a body | `(C -> A ; B)` |

A literal that gives its own time keeps it; a literal that gives no time takes
the time of the clause that contains it. The engine reads some parts at one
instant: the body of an intensional fluent, the conditions of a causal law, a
`false` sentence, and the argument of `not`. In those parts, each literal
without its own time is at that instant.

You can calculate times: `T2 is T1 + 3`, `T1 < T2`, and the usual comparisons,
all as in Prolog.

## 12. Changing the state directly

When no event is worth naming and the program only needs to change the state,
the engine provides three actions:

```prolog
if   emergency at T
then initiate alarm(on) from T to T2.

if   cleared at T
then terminate alarm(on) from T to T2.

if   sale(Amount) at T
then update B1 to B2 in balance(shop, B1) from T to T2.
```

`initiate F`, `terminate F` and `update Old to New in F` accept the same time
endings as all other events (§11). They are ordinary actions in every respect:
preconditions apply to them, they appear in the trace, and the engine can
explain them.

## 13. Observations

An observation is an event that comes from outside the program. Observations
can be written in the program itself, which is how a test scenario is scripted.

```prolog
observe payment(alice, 100) from 2 to 3.
observe request(bob) to 5.
observe tick, tock from 4 to 5.
```

A run observes its first event at cycle 2, because it starts from the state at
cycle 1. An observation `from 0 to 1` is therefore never in the run, as in LPS1,
and LPS2 reports it with the warning `observed_too_early`. To say what is true
when the run starts, use `initially`.

An observation is the only way for a predicate declared with `events` to come
into a run. The program selects its `actions`, and the world gives its `events`.

A program that gets its events from the real world instead of a script receives
the same events through the network (the `observe` operation) or through the
mailbox of a continuously running session; the program itself does not change.

The program's preconditions apply to observed events: the engine refuses an
observed event when one of them is true (§10).

A continuously running session can also control **who can send which events**.
The session is started with a list of **channels**, each naming the event
predicates that it can carry. The session discards an event whose predicate is
not on its channel's list, and reports each discarded event instead of dropping
it silently. The mouse events of §18b arrive on a channel whose list is the
program's own declarations.

## 13a. How a program runs, step by step

This section answers what §1 leaves open: the order of the engine's work in a
cycle, which goal it works on first, when it selects an action, when an action
is postponed, and when a run fails. Every statement below was checked by
running the programs of this section. The tutorial
[How a program runs](../tutorials/how-lps-runs.md) covers the same ground more
slowly, with exercises.

### Time, and where a run's records go

The engine records the **initial state**, which is the state of cycle 1, at
time 0. It then runs cycle 1, cycle 2, and so on, until `maxTime`.

An action that the engine selects in cycle `T` occurs **from `T` to `T+1`**.
The trace shows it under `events/T+1`, and its effects are in `fluents/T+1`. So
the line `events/3 [serve(ann)]` means that the engine selected `serve(ann)` in
cycle 2.

An observed event `observe e from 2 to 3` appears under `events/3` in the same
way, with its effect in `fluents/3`. An event that the program receives and an
action that it selects can both occur from 2 to 3; they then occur together, as
one step.

### The steps of one cycle

In cycle `T`, the engine does these steps, in this order:

1. **It records what occurred from `T-1` to `T`.** These are the actions that
   it selected in the previous cycle, and the events observed for that step.
2. **It updates the state.** The causal laws (§5) of those events and actions
   give the state at `T`. The engine reads the conditions of a causal law in the
   state from which the event started, and applies the effects of several
   actions one after the other, so two `updates` of the same fluent in one step
   see each other's results (§3, `unserializable`).
3. **It fires the reactive rules.** Each reactive rule whose antecedent is true
   at `T` fires once for each way in which the antecedent is true: for example,
   `if waiting(P) at T` with two people waiting gives two **rule instances**.
   Each rule instance adds one **goal**, the rule's consequent with the values
   found, to the goals the engine already has. An antecedent that mentions an
   event is true in the cycle in which the event *ends*. An antecedent that
   spans several cycles (`badge from T1 to T2, pull from T3 to T4`) is followed
   from cycle to cycle, and the rule fires in the cycle in which its last
   condition becomes true.
4. **It records the state at `T`** (`fluents/T`).
5. **It takes in the observations for the step from `T` to `T+1`.** If a
   precondition prevents those events, the engine refuses all of them (§10).
   Observed events come before the program's actions: with a precondition such
   as `false a, e`, when the event `e` is observed for the same step, the
   action `a` is postponed.
6. **It works on the goals**, one after the other, the goals from earlier
   cycles first (see *Which goal goes first* below). It takes each goal from
   left to right, as far as the goal can go in this cycle:
   - It checks a fluent condition against the state at `T`. The goal stops
     there if the condition gives a later time, or if the condition is not true
     yet and its time is open.
   - It replaces a composite event (§7) with its definitions. When there are
     several, it works on all of them at once, in file order, keeps the first
     one that completes, and stops the others. It does not cancel an action
     that a stopped definition has already selected: with `job if a1, a2` and
     `job if b`, `a1` and `b` both occur in the first cycle, and then `b`
     completes `job`.
   - It **selects** an action whose start can be `T` immediately, unless a
     precondition prevents it (see the text below). An action whose start is
     later is left for its cycle.
7. **It checks the constraints on the next state.** From the selected actions
   and the observed events, the engine calculates the state at `T+1` and checks
   each `false` sentence against it, including the sentences about the result
   of an action (§10). If a sentence is broken, the engine goes back through its
   selections in step 6 and delays some actions to a later cycle. If no action
   can be delayed, because the actions involved have fixed times, the run
   fails.
8. **It moves to cycle `T+1`**. It keeps each goal that is not complete.

### When an action is chosen, and when it waits

The engine selects an action **as early as its times allow**, so it acts on a
goal with open times in the cycle in which it made the goal.

The engine checks a precondition when it reaches the action, against the state
at `T`, the events observed for the step, and the actions it has already
selected for the same step. If the precondition prevents the action, what
happens next depends on the action's times:

- **The times are open** (`then serve(P) from T2 to T3`): the goal is
  postponed, and the engine tries again in the next cycle and in each cycle
  after that.
- **The start is fixed** (`then serve(P) from T to T2`, where `T` is the time of
  the antecedent): the action cannot occur later, so the goal fails.

A goal that is postponed for the whole run is not an error: the run still ends
in `success` when it reaches `maxTime`.

### When a run fails

A goal made by a reactive rule must be achieved. If it can no longer be
achieved, the engine stops the cycle and the whole run ends in `failure`. A
goal can no longer be achieved when:

- its action has a fixed time, and a precondition prevents the action at that
  time;
- a deadline in the consequent has passed: `then a from T2 to T3, T3 =< 3`
  fails in cycle 4 if `a` has not occurred by then;
- every definition of a composite event that it needs has failed.

A rule whose consequent must occur immediately is therefore a promise that the
action will be permitted. If that promise cannot be kept, leave the times open
or add a condition to the antecedent.

### Which goal goes first

When several goals need the same cycle, for example when a precondition permits
only one of two actions, the order in which the engine works on the goals
decides:

- The goals from earlier cycles come **before** the goals made in this cycle, and
  the goal that has waited longest is first.
- Among the goals made in the same cycle, the goal of the rule written first is
  first. Several goals of one rule follow the order in which the engine finds the
  facts that make the rule's conditions true.

A reader of the program may not notice that the order of the rules decides. If one
goal must go before another, say so in the program: the precondition
`false serve(P), waiting_since(P, T1), waiting_since(_, T2), T2 < T1` makes the
customer who has waited longest go first, in whatever order the facts are written.
The tutorial has an example.

LPS1 used another order: the last of the new goals first, and the older goals in an
order that changed from one cycle to the next. The directive
`:- lps_engine(reactive, [order(lps1)]).` asks for it. LPS2 uses it for the programs
of the LPS1 corpus, because some of them succeed in no other order.
`docs/dev/semantics/selection-spec.md` (SP1, SP4 to SP6) describes both for
developers.

### Goals are kept, and are not repeated

Once the engine has made a goal, it works on it until it is achieved or fails,
even after the antecedent that made it stops being true. In the program below,
both rules fire in cycle 1, and the precondition permits only one of the two
actions in each cycle. The engine does `second` first, which ends `go`, and
still does `first` one cycle later:

```prolog
maxTime(5).
fluents  go.
actions  first, second.
initially go.
first  terminates go.
second terminates go.
if go at T then first  from T2 to T3.
if go at T then second from T2 to T3.
false first, second.
```

```
events/2         [second]
events/3         [first]
```

A rule whose antecedent stays true fires again in each cycle and adds a goal
each time. A goal that asks for exactly the same thing as an earlier goal adds
no new action: one action achieves both.

### A worked example: `examples/start/cafe.lps`

```prolog
maxTime(6).

fluents  waiting(_), open.
events   arrives(_), opens.
actions  serve(_).

initially waiting(ann), waiting(bob).

observe opens from 1 to 2.
observe arrives(carl) from 2 to 3.

opens      initiates  open.
arrives(P) initiates  waiting(P).
serve(P)   terminates waiting(P).

if   waiting(P) at T
then serve(P) from T2 to T3.

false serve(_), not open.
false serve(P1), serve(P2), P1 \= P2.
```

```
fluents/0        [waiting(ann),waiting(bob)]
fluents/1        [waiting(ann),waiting(bob)]
events/2         [opens]
fluents/2        [waiting(ann),waiting(bob),open]
events/3         [arrives(carl),serve(ann)]
fluents/3        [waiting(bob),open,waiting(carl)]
events/4         [serve(bob)]
fluents/4        [open,waiting(carl)]
events/5         [serve(carl)]
fluents/5        [open]
fluents/6        [open]

success (success)
```

| cycle | the state | the rule fires for | the goals, in the order tried | selected | why |
|---|---|---|---|---|---|
| 1 | Ann and Bob wait; the café is closed | Ann, Bob | Ann, Bob | nothing | `false serve(_), not open` prevents both actions; their times are open, so both goals are postponed. `opens` is observed for the step from 1 to 2 |
| 2 | Ann and Bob wait; the café is open | Ann, Bob (the same goals again) | Ann, Bob | `serve(ann)` | the café is open. Ann's goal is first, because her fact is first in `initially`, and the engine selects `serve(ann)`; `false serve(P1), serve(P2), P1 \= P2` then prevents `serve(bob)`, which is postponed. `arrives(carl)` is observed for the same step |
| 3 | Bob and Carl wait | Bob, Carl | Bob, then Carl | `serve(bob)` | Bob's goal is older than Carl's, so the engine tries it first, and Carl's service is prevented |
| 4 | Carl waits | Carl | Carl | `serve(carl)` | no other goal needs the cycle |
| 5, 6 | nobody waits | — | — | nothing | `maxTime(6)` ends the run |

You can ask the engine about each row:

```sh
./lps explain examples/start/cafe.lps --ask "why_not(happened(serve(bob)), 3)"
# a denial blocked serve(bob) — false [happens(serve(ann),2,3),happens(serve(bob),2,3),ann\=bob]
```

The time in the question is the time at which the action would have *ended*:
Bob was not served in cycle 2, so the question uses
`happened(serve(bob)), 3`.

If the rule's consequent is changed from `serve(P) from T2 to T3` to
`serve(P) from T to T2`, the run ends in `failure` in cycle 1, because each
service must now occur in the cycle in which its rule fired, and the closed café
prevents that. If the first precondition is also removed, the run still fails in
cycle 1: two services must occur in cycle 1, and the second precondition
permits only one.

## 14. Planning

```prolog
:- lps_engine(planning, [horizon(10), max_concurrency(2)]).

achieve loc(wolf, north), loc(goat, north), loc(cabbage, north), loc(farmer, north).
```

`achieve` gives a group of fluents that the engine must make true together.

The planner searches through **sets of actions in the same cycle**, not
through single actions, because LPS selects several actions in each cycle. It
uses the same causal laws and the same `false` sentences as the engine does
when it is not planning: there is no separate planning language, and no
construct means something different in the planner.

A plan is a list of sets of actions. The ordinary cycle carries it out, one set
per cycle, with the ordinary checks of preconditions and constraints, so the
trace of a run with a plan is an ordinary LPS trace.

| Option | Default | Meaning |
|---|---|---|
| `horizon(N)` | 12 | the longest plan, in cycles |
| `max_concurrency(N)` | 3 | the maximum number of actions in one cycle |
| `search(S)` | `auto` | `bfs`, `greedy`, `astar` or `auto` — see the text below |
| `nodes(N)` | 1000 | the number of states that breadth-first search can examine before `auto` changes the search |
| `on_plan_failure(P)` | `replan` | `replan` or `reactive`, for when the plan stops agreeing with what occurs |

**There are three searches.**

`bfs` is breadth-first search. The planner tries every plan of one cycle, then
every plan of two cycles, and so on. If a plan exists within the horizon,
breadth-first search always finds one, and the plan it finds is **the
shortest**. That matters when the shortest plan is the interesting answer: the
seven crossings of the wolf, goat and cabbage puzzle are *the* solution, not
just a solution. But the work of breadth-first search grows very quickly with
the length of the plan, and at about twelve steps it is no longer practical.

`greedy` is greedy best-first search. It scores a state by solving an easier
version of the problem, in which no action ever undoes anything and an action
needs only the facts its preconditions ask for, not the absence of facts. The
score is the sum, over the goals, of the number of rounds that the easier
problem needs to reach each one. The score is not exact, so the plan may not
be the shortest, but the search is much faster when there are many states.
Greedy search also detects dead ends: if the easier problem has no solution
from a state, neither has the real problem, so the search abandons that state
instead of merely ranking it low. A goal with `not`, and a goal that is an
intensional fluent, do not count in the score and never make a state a dead
end.

`astar` is A\* search ("A star"). It uses the same easier problem, but scores a
state by the number of rounds the easier problem needs for the goal it reaches
*last*, not by the sum. That score is never larger than the number of cycles
really needed, so A\* search finds **the shortest** plan, as breadth-first
search does, while examining far fewer states. Use `astar` for a shortest plan
that is too long for breadth-first search.

`auto`, the default, starts with breadth-first search and allows it the number
of states set by `nodes(N)`; if breadth-first search uses them all, `auto`
switches to greedy search. `examples/start/blocks.lps` compares the searches on
one problem, seven blocks and seven moves: greedy search finds the plan after
examining 7 states, A\* search after 143, and breadth-first search after 617.

**What the planner did.** After a run, the editor's status line shows the
length of the plan, the search that found it, and the number of states
examined; hovering over the status line also shows the number of states
generated and the time taken. On the command line, `./lps run` and `./lps pddl`
print the same facts on a line that starts with `planner:` or `;`.

**Why an action did not occur.** Right-click an action on the timeline and ask
why another action did not occur at a cycle. If a precondition of that action
did not hold at the start of the cycle, the answer names the denial and gives
each condition with its value, for example `holding(d) did not hold`. If the
plan does the action at another cycle, the answer says so too.

The options can also be given on the command line, where they override the
directive in the file:

```sh
./lps run examples/start/blocks.lps --search bfs --horizon 14 --nodes 1000
```

With the default `lps_engine(reactive)`, `achieve` is an error, on purpose: a
program should not start behaving as a planning program only because someone
added a line to it.

## 15. Settings

Settings are ordinary facts, or rules when a value has to be calculated.

| Setting | Meaning |
|---|---|
| `maxTime(N)` | stop after N cycles. Without this setting, a run does not stop by itself |
| `maxRealTime(Seconds)` | stop after that number of seconds of *simulated* time |
| `simulatedRealTimePerCycle(Seconds)` | the number of seconds of simulated time for one cycle |
| `simulatedRealTimeBeginning(Stamp)` | the instant that agrees with cycle 1 |
| `minCycleTime(Seconds)` | in a continuously running session, the real time that a cycle must take, at least. A session ignores it when the program declares `simulatedRealTimePerCycle` |

**There are two independent clocks.** `simulatedRealTimePerCycle` says what a
cycle *means*; `minCycleTime` says how long a cycle must *take* on the
computer, which matters only in a continuously running session (§13, and
[`ide.md`](../guide/ide.md)).

LPS2 calculates the simulated time from the cycle number and never reads the
computer's clock during a cycle, so a run gives the same answer on every
computer:

```
real_time(T) = simulatedRealTimeBeginning + T × simulatedRealTimePerCycle
```

`real_time` is therefore not the time on the clock, even in a continuously
running session. A program that reacts to real time sets `minCycleTime`, writes
each delay as a number of cycles, and receives the time of day as an event;
[Logical English for LPS §3.12](le-for-lps.md#312-programs-that-react-to-real-time)
shows how, with examples.

## 16. Vocabulary the engine provides

**Fluents that are always available.** You never declare these fluents:

| Fluent | Meaning |
|---|---|
| `real_time(Seconds)` | the simulated time of the current instant |
| `lps_user(User)`, `lps_user(User, Info)` | the person who runs the program, when the software that runs it gives a name |

**Events and actions that are always available:**

| Term | Meaning |
|---|---|
| `lps_terminate`, `lps_terminate(Reason)` | stop the run. You can use it as an action, or send it from outside |
| `real_date_begin(Date)`, `real_date_end(Date)` | the start and the end of a calendar day, as composite events |
| `end_of_day(Date)` | the limit between two days |

**Predicates from outside the program.** The program is loaded into its own
Prolog module (§17). A rule body can call any predicate that this module can
see, including the built-in predicates of Prolog, and the engine calls it.

Two special cases have names. An **external action** is an action with no
causal laws, whose effect is a call to Prolog. An **external fluent** is a
fluent that a Prolog predicate answers instead of the stored state. LPS1 used
external actions and external fluents for input and output.

External fluents are also why `holds(true, T)` succeeds: the program's module
can see `true/0`, so `true/0` is an external fluent that is always true. The
engine relies on this when it gives a composite event an implicit end time.

## 17. Access to Prolog

An LPS file is a Prolog file. The engine loads the whole file into a Prolog
module of its own, separate from every other program's, so:

- **Ordinary clauses** (§9) are available in all parts of the program.
- **Built-in predicates** are available: arithmetic, `format/2`, `sort/2`,
  `between/3`, comparison, and the predicates for names and text.
- **Library modules** are loaded with an ordinary directive, which applies to
  the program's module:

  ```prolog
  :- use_module(library(lists)).
  :- use_module(library(apply)).
  :- use_module(library(clpfd)).
  ```

- **Other files** can be included:

  ```prolog
  :- include(system('date_utils.pl')).      % a helper from the LPS1 tree
  :- include('my_helpers.pl').
  ```

- **Directives**: every directive other than `lps_engine/1,2` runs as an
  ordinary Prolog directive when the file is loaded, and the translator
  otherwise ignores it.

**The sandbox.** A server that receives programs and runs them checks each
program's Prolog, while translating it, with SWI-Prolog's `library(sandbox)`.
The check permits arithmetic, `findall/3`, `format/2`, `assert`/`retract`,
printing and similar operations. It refuses anything that can reach the
computer itself (files, other programs, the shell), and also a call that the
program builds while it runs, because the check cannot follow such a call. The
server does not run a refused program, and the message gives the goal that was
refused. The HTTP server (the web server) does the check unless it is started
with `LPS_SANDBOX=0`; the command line does it only with `--sandbox` or
`LPS_SANDBOX=1`. The check is not a time limit: a program can still loop
forever within one cycle.

Two cautions:

Do not put side effects, such as printing or writing a file, in the bodies of
rules. The engine can call a body many times in one cycle, and the planner
calls bodies for states that it only examines and that may never occur. Put
effects in actions.

If one of your predicates has the same name and number of arguments as a
predicate of the engine's internal vocabulary (`holds/2`, `happens/3`,
`initiated/3` and others), the engine does not see your predicate. Give it
another name.

## 18. Saying how a program should be drawn: `display/2`

A program can say how its fluents and events are drawn, and the editor then
replays the run as a picture. `display/2` is the declaration that LPS1 used for
drawings, so existing `display/2` clauses work unchanged.

```prolog
display(light(Place, on),
        [ type:raster, scale:0.2, source:'https://…/light-bulb.png', position:[X, Y] ])
    :- locationXY(Place, RX, RY), X is RX + 75, Y is RY + 120.

display(location(P, L),
        [ type:ellipse, label:P, point:[PX, PY], size:[20, 40], fillColor:green ])
    :- locationXY(L, X, Y), PY is Y + 10,
       (P = dad -> PX is X + 25 ; PX is X + 50).

display(timeless, Divisions)
    :- findall([type:rectangle, label:D, from:[X, Y], to:[TX, TY], strokeColor:black],
               ( locationXY(D, X, Y), TX is X + 150, TY is Y + 150 ),
               Divisions).
```

The first argument is a fluent or an event. The second is **one list of
properties**, or **a list of such lists**, one for each object to draw.
`display(timeless, …)` describes the background: the objects that do not change
over time.

**Shapes:**

| `type:` | Properties |
|---|---|
| `rectangle` | `from` and `to`, or `point` and `size`; `radius` makes the corners round |
| `circle` | `point` / `position` / `center`, and `radius` |
| `ellipse` | a position, and `size` |
| `arc` | a position, `radius` (or `radius1` and `radius2`), `angle`, `rotation` |
| `line` | `from`, `to` |
| `path` | `segments:[[X,Y], …]`, and possibly `tension`; or `data`, an SVG path string |
| `star` | `center`, `points`, `radius1`, `radius2` |
| `regularPolygon` | `center`, `sides`, `radius` |
| `text` / `pointtext` | `point`, `content` |
| `raster` / `image` | `position`, `source` (a URL), `scale` |
| `arrow` | `from`, `to`, `biDirectional` |

**Properties that all shapes can have:** `label`, `fillColor`, `strokeColor`,
`strokeWidth`, `opacity`, `shadowColor`, `shadowOffset`, `fontSize`, `scale`,
`pattern` (with `patternColor` and `patternScale`).
A colour is a name, a `'#rrggbb'` code in quotes, or a list `[R, G, B]` of
numbers from 0 to 1. The editor accepts LPS1's `id`, `sendToBack` and
`bringToFront`, but they have no effect.

**Coordinates.** The origin is at the **bottom left**, and y increases upwards,
as in LPS1's drawings. Sizes and positions are in pixels. The editor scales the
view to show the whole space that the scene uses.

**Four rules**, all inherited from the way LPS1 drew a scene:

- A `display/2` clause must work when its first argument is not yet bound, so
  do not put a cut or an if-then-else in the head position; put the conditions
  in the body.
- Once the fluent or event matches, every variable in the list of properties
  must have a value.
- The editor draws only the **first** solution for a given subject.
- The engine *calls* `display/2`, so a clause with a side effect performs it
  once for every scene the editor draws.

**The icon library.** `[type:raster, icon:NAME]` draws one of 134 pictures kept
on this server, so a computer with no internet connection can still show an
animation. *Help ▸ About the icons, fills and objects* shows each name with its
picture and its licence. Use an icon rather than `source:` with a URL (a web
address): many LPS1 examples refer to clipart on web sites that no longer
provide it, and those pictures now show as holes.

**The fill library.** `pattern:NAME` fills the surface of a shape with one of
nineteen tiles: `hatch`, `crosshatch`, `dots`, `grid`, `checker`, `bricks`,
`waves`, `zigzag`, `stripes`, `scales`, `honeycomb`, `noise`, … The same dialog
lists them. A fill says what a surface is *like*, where an icon says what a
thing *is*: it shows a difference that a scene of flat rectangles otherwise
cannot, such as hatched for not available, bricks for built, waves for water.
The tile takes the shape's colour and gives itself an ink that contrasts with
it, so one name works with every colour in the scene. `patternColor` changes
the ink, and `patternScale` the size of the tile. The project draws the tiles
itself, so there is no licence, no attribution, and nothing fetched from
elsewhere.

**Composite events are subjects too.** The engine records a composite event (§7)
with its own interval, and the scene passes it to `display/2` as
`happens(Event, Start, End)`, so a clause can draw an *act* as a bar from its
start to its end:

```prolog
display(happens(deal_with_goat(_, To), S, E),
        [ type:rectangle, from:[X0, 40], to:[X1, 54], fillColor:'#4c6ef5', label:To ])
    :- X0 is S * 24, X1 is max(E * 24, X0 + 8).
```

An act that has started stays in the picture, so the lanes show a history of
what the run did rather than a brief flash in the cycle in which the act ended.

**Let the editor write the drawing.** The editor's *Animate in 2D* and *Animate
in 3D* buttons ask a language model for a **plan**, and the editor then
calculates the positions and sizes from the plan itself. The model never writes
a coordinate, so the parts of the result never overlap. One plan serves for
both the two-dimensional and the three-dimensional picture.

A plan says one or more of six things about the program's fluents, and it must
cover **all the fluents that change**. Before the model makes a plan, the
editor runs the program and gives the model the fluents that start and stop; if a
plan leaves one of them out, the editor sends it back to the model with the
missing names.

- **Containers and members**, for a fluent that says *where a thing is*, when
  the place is not itself one of the things: `loc(Object, Where)`,
  `at(Robot, Room)`, `in(Parcel, Van)`. The containers are the values of the
  place argument, and the members are the things that move between them. All
  containers share one grid, so a thing keeps its column in every container.
- **Stacks**, for a fluent that says what a thing stands on, when the support
  is *another thing of the same kind*, as in `on(Block, Support)`. This case is
  recognised by the same names appearing on both sides: `on(a, b)` and
  `on(b, c)` make `b` both a thing and a place.
- **Gauges**, for a fluent that says *what value something has*: `heating(on)`,
  `temperature(14)`, `balance(alice, 100)`. Nothing moves; each gauge is a
  labelled box that shows the current value.
- **Lamps**, for a fluent that is only true or false: `alerted`, `stopped`,
  `in_station`. A gauge without its `value_var` is a lamp. The box is there
  while the fluent is true and absent while it is not. Below it stays an
  **empty socket**, a dim outline with the caption, so that off looks like off
  and not like a picture that the editor failed to draw. Some programs, such as
  the London Underground notice, have a state made only of a few flags, and
  lamps are the only shape that can draw them.

A gauge or a lamp can have a **key**. `balance(Who, Amount)`, `available(Fork)`
and `fire(Room)` say something about *one of many things*, and each of those
things gets its own socket, captioned with its name. Without a key, the editor
draws only the first thing, because `display/2` gives one solution per subject:
five available forks would become one box with four empty sockets below it.
The editor decides which argument is the key, and which values it takes, from
the **run**, not from the plan alone. A fluent that is true for several of its
instances in the same cycle is a set of things, and each thing gets a box; a
fluent that never is, is a value, and gets one box. (`temperature(14)` and
`temperature(15)` are two cycles, not two boxes.)
- **Grids**, for a fluent that places a thing by **coordinates** instead of by
  the name of a place: `location(Car, 2-1, Heading)`, `at(Robot, X, Y)`. The
  plan names the argument for the thing and the position, which is either one
  argument holding a pair such as `2-1` or two numeric arguments. The editor
  draws a map with north at the top and puts each thing in the cell given by its
  coordinates. The run decides the size of the map and which cells are drawn as
  roads: the map covers every position reached, with one cell of margin, and
  visited cells are shaded. Grids are drawn in two dimensions only; *Animate in
  3D* says so instead of drawing one.
- **Spans**, for a **composite event**, for example `deal_with_goat(From, To) from T1 to
  T2 if …`. Each composite event has its own lane, with one bar for each
  occurrence, from the start of the act to its end. Spans are the only shape
  that tells a *story* about a program: together the bars make a chart of what
  the run did. A lane is for things that **take time**, so an act whose start
  equals its end is drawn as a tick, not a bar. A bar too narrow for its label
  is drawn without it. (The timeline shows every occurrence, whatever its
  width.)

**A plan that nearly fits a shape is drawn as that shape.** If the
"containers" of a container layer are all coordinates in the run, such as
`2-1`, `2-2` and `6-5`, the editor draws the layer as a grid, because a box per
coordinate would show one car in each box and no streets.

A layer whose template names one specific thing (`loc(wolf, Where)`), or whose
`member_var` is not one of its template's variables, does not have the two
arguments that a container and a member need. The editor draws it as the shape
it nearly fits: a gauge of what that one thing does, or a lamp per thing where
the run shows several, and a note says what happened. The editor then reports
what it actually drew, measured on the scene it made rather than on the plan:
the number of containers and things in the summary, and the check that sends a
missing fluent back to the model.

**What the editor does not ask the model.** The *program* already settles two
things, so the editor reads them from it. The first is which fluents are
**intensional** (§8): the editor draws them as outlines, because no event sets
them, and a reader who took one for a stored fluent would look for the event
that set it. The second is the order in which the program's **rules** mention
its fluents: the editor follows that order, so two fluents that appear in one
rule are next to each other in the drawing. A member of a plan can also have a
`pattern` (a fill, see above) and a `model` (a named 3D object, §18a).

**A stack is not a container.** A blocks-world program drawn as containers and
members gives one box per block, each holding one small square: every block
appears twice, once as a container and once as a thing, and there is no tower.
So when a plan makes containers of things that it also puts *in* containers,
the editor treats it as a stack, and a note says so.

A stack has no table of positions, because the height of a block in the
drawing depends on the number of blocks below it, which changes from cycle to
cycle. The editor instead writes two short rules that walk down through the
state, `lps_pile_top/2` and `lps_pile_x/2`, which call `state/1`
(`examples/start/blocks3d.lps` writes the same rules by hand). The drawing
layer connects `state/1` to the cycle being drawn, so the tower in the picture
is the tower at that cycle, and blocks move in and out of it as the program
moves them.

**How much of this document the assistant is given.** A question that you type
about an LPS program receives the whole of this document. (For a Logical English
document, the assistant receives [`le-for-lps.md`](le-for-lps.md) and LE2's
language reference instead, with only the reading sections of this one.) The two *Animate* buttons receive only the
sections that help to read a program: §§1, 3, 4, 5, 8 and 11. The editor takes
them from this file by section number, so there is no second copy to drift out
of date. Those sections come to about 1,500 tokens instead of 9,000 (a token is
the unit in which a language model measures text, about three-quarters of a
word).

The reason is practical: with a program and the icon catalogue, the whole
reference made a request of more than 12,000 tokens, which a model limited to
8,192 tokens refused. For the same reason, the editor sizes the space for the
answer from the size of the program instead of using a fixed amount. Where a
provider publishes how much text a model can receive at once (Groq does;
OpenAI and Anthropic do not), the editor marks the models that are too small,
refuses to send the request to them, and names a model that is large enough.

The result in your file is ordinary Prolog: a table of positions (`lps_slot/4`
for containers, `lps_cell/6` for the cells of gauges and lamps, or
`lps_column/2` with the two rules that walk down a stack), a background, and one
`display/2` rule for each layer, stack, gauge and lamp. The three-dimensional
versions have a `3` in their names (`lps_slot3/4`, `lps_cell3/5`,
`lps_column3/2`, `lps_pile_top3/2`), so one program can hold both pictures at
once. Both share `lps_look/3`, because what a thing looks like is the same fact
in two dimensions and in three.

## 18a. Three dimensions: `display3d/2`

`display3d/2` is a separate declaration, not another reading of `display/2`.
Two-dimensional properties do not carry over reliably into three dimensions,
where the result can show a meaning that the author did not intend, and a
program can have good reason to hold both pictures at once, with different
things in them.

```prolog
display3d(on(Block, Support), [ type:box, position:[X, Y, 0], size:[1.6, 1.6, 1.6],
                                color:Colour, label:Block ]) :-
    block_colour(Block, Colour), x_of(Block, X),
    height_of(Support, H), Y is H + 0.8.

display3d(timeless, [ [type:ground, size:[24, 24], color:'#23262e'],
                      [type:camera, position:[7, 5, 10], lookAt:[0, 1.6, 0]],
                      [type:light,  position:[6, 12, 8], intensity:1.2] ]).
```

| `type:` | Properties |
|---|---|
| `box` | `position`, `size:[W,H,D]` |
| `sphere` | `position`, `radius` |
| `cylinder` | `position`, `radius`, `radius2`, `height` |
| `cone` | `position`, `radius`, `height` |
| `plane` | `position`, `size:[W,H]` |
| `ground` | `size:[W,H]` — a plane at y = 0 |
| `line` | `from:[X,Y,Z]`, `to:[X,Y,Z]` |
| `arrow` | `from`, `to` |
| `text` | `position`, `label`, `scale` |
| `model` | `position`, `model:NAME`, `scale` — an object with a name, from the catalogue |
| `camera` | `position`, `lookAt` — only in `timeless` |
| `light` | `position`, `intensity`, `color` — only in `timeless` |

Properties that all objects can have: `color`, `opacity`, `rotation:[Rx,Ry,Rz]`
in degrees, `label`, `labelScale`, and `pattern` (the same fill library as in
§18, used here as the texture of the material).

**The object catalogue.** `[type:model, model:tree]`, or only `model:tree`
on any object, draws one of thirty-four named things: `person`, `robot`,
`animal`, `tree`, `house`, `bank`, `hospital`, `factory`, `car`, `truck`,
`train`, `boat`, `plane`, `box`, `crate`, `barrel`, `bag`, `coin`, `key`,
`door`, `flag`, `sign`, `table`, `chair`, `bed`, `cup`, `book`, `rock`,
`cloud`, `fire`, `bulb`, `tower`, `arrow`, `bird`. *Help ▸ About the icons,
fills and objects* shows them, with the purpose of each. The catalogue is to a
three-dimensional scene what the icon library is to a two-dimensional one: it
turns a floor plan of boxes into a scene of things.

The editor **builds** each object from simple shapes, in the object's `color`,
so the object appears immediately, scales with `scale`, and cannot go missing
the way a ready-made shape fetched from elsewhere can. If the catalogue does not
have a `model:` name, the editor ignores the name and draws the object's
`type:`, so naming a model is always safe. (CC0 libraries of ready-made shapes
exist: [Kenney](https://kenney.nl/assets),
[Quaternius](https://quaternius.com) and [Poly Pizza](https://poly.pizza). They
are the answer if photoreal objects are ever needed, at the cost of megabytes,
software to read the shapes, and a download when the editor is built; and a
scene shows these things only at thumbnail size.)

**Coordinates** are right-handed, with **y upwards**, as is usual in three.js.
Unlike in two dimensions, no existing programs expect another direction for up.

**Animate in 3D uses the same plan as Animate in 2D** (§18). The grid of
containers becomes a floor plan, the two-dimensional point (x, y) becomes
(x, z), things stand up from their slab, and a stack becomes a tower. The editor
calculates the ground, the camera and the light itself rather than keeping them
from an earlier drawing. A member of the plan that gives a `model` appears as
that object; one that does not is a box, as before.

**A declared camera is a starting camera.** The editor uses a declared camera
when it first draws the scene and not afterwards, so moving the cycle slider
does not change the zoom. The ⤢ button returns to the declared camera.

**Labels take their colour from the current theme**, with an outline in the
background colour, so they stay readable on a light background and where they
cross a solid object. `color:` changes the colour of the text; the outline
stays.

## 18b. The mouse as an input

An animation can be something that you act on, not only a picture. A program
that **declares `lps_mousedown/3`, `lps_mouseup/3` or `lps_mousedrag/3` as
events** receives them from a two-dimensional or three-dimensional window that
follows a continuously running session. Each event gives the position of the
mouse pointer, in the program's coordinates, and the mouse button used.

```prolog
events lps_mousedown(_, _, _).

%  The reverse of the drawing below — a scene and its hit test have to agree.
lamp_at(X, N) :- N0 is X // 70, N is N0 + 1, N >= 1, N =< 4.

if   lps_mousedown(X, _, _) from _ to T1, lamp_at(X, N)
then toggle(N) from T1 to T2.
```

A program that does not declare those events receives nothing, and its window
does not watch the mouse: a click on the picture is only a click on a picture.
The server decides this from the program itself: the mouse events the program
can receive **are** the ones it declares, so an animation cannot be used to
inject an event that the program did not ask for.

In three dimensions, the window gives the point `(x, z)` where a straight line
from the mouse pointer into the scene meets the ground plane.
`examples/start/lights.lps` is a full example.

## 19. The operator table

These operator declarations let Prolog read the written form, by saying how the
words of a sentence group together. They are declared in `src/core/lps_ops.pl`,
and every program that reads LPS terms needs them.

| Priority | Type | Operators |
|---:|---|---|
| 1200 | `xfx` | `then` |
| 1190 | `xfx` | `if` |
| 1185 | `fx` | `if` |
| 1100 | `xfy` | `else` |
| 1050 | `xfx` | `initiates`, `terminates`, `updates` |
| 1050 | `fx` | `observe`, `false`, `initially`, `fluents`, `events`, `prolog_events`, `actions`, `unserializable`, `achieve` |
| 1050 | `xfy` | `::` |
| 999 | `fx` | `update`, `initiate`, `terminate` |
| 997 | `xfx` | `in` |
| 995 | `xfx` | `at`, `during`, `from` |
| 994 | `xfx` | `to` |
| 900 | `fy` | `not` |

`from` binds less tightly than `to`, so Prolog reads `E from T1 to T2` as
`from(E, to(T1, T2))`.

## 20. Running a program

```sh
./lps run prog.lps                     # run to maxTime, printing the trace
./lps run prog.lps --cycles 5 --json
./lps step prog.lps --cycles 3         # one report per cycle
./lps state prog.lps                   # the fluents at the end
./lps dump prog.lps                    # the internal form, then the program's own Prolog
./lps explain prog.lps --ask "why(happened(row(south,north)), 2)"
./lps explain prog.lps --ask "why_not(happened(pay(bob,10)), 4)"
./lps timeline prog.lps
./lps changes prog.lps --at 2
./lps automaton prog.lps
./lps live prog.lps --cycle-ms 400     # a session that does not stop; type events
./lps solidity prog.lps                # the program as a Solidity contract, or why not
./lps ide                              # the editor, in a browser, on port 3060

./lps pddl domain.pddl problem.pddl    # a PDDL problem, planned
./lps drools rules.drl                 # a Drools rule file, run
./lps play story.le                    # an interactive-fiction story (needs LE2)
./lps inform story.ni --out DIR        # an Inform 7 source, as a Logical English story
```

All the work of the command line and of the editor goes through one web
request, `POST /lpsapi`, whose `operation` field says what is wanted, so
anything the editor does can also be done with `curl`, the command-line tool
that sends web requests. See [`ide.md`](../guide/ide.md).

**Deploying as Solidity.** `./lps solidity` (and *Misc ▸ Deploy as
Solidity* in the editor) writes a program as a smart contract, a program that
runs on a blockchain. The fluents become state, each action becomes a function,
each precondition becomes a `revert`, each causal law becomes a write to the
state, and `initially` becomes the constructor. Only programs with a direct
translation are written. The command refuses any of the following, citing the
line it comes from, and then writes nothing:

- reactive rules,
- intensional fluents,
- composite events,
- planning,
- events that the environment observes (not actions that someone calls),
- the program's own Prolog,
- timeless rules,
- a read that must search a fluent,
- arithmetic that does not use integers,
- constraints on two actions.

A fluent with a default (§3a) is written as a plain mapping when its default is
the zero of its type; any other default is refused.

## 21. Further reading

**The language and the theory behind it**

- Robert Kowalski and Fariba Sadri, *Reactive Computing as Model Generation*,
  New Generation Computing 33(1), 2015: the declarative and operational
  semantics of LPS.
  <http://www.doc.ic.ac.uk/~rak/papers/LPS%20revision.pdf>
- Robert Kowalski, *Computational Logic and Human Thinking: How to be
  Artificially Intelligent*, Cambridge University Press, 2011: the ideas behind
  LPS, and the source of the programs in `examples/collections/kowalski-book/`.
- The KELPS kernel, on the RuleML wiki:
  <http://wiki.ruleml.org/index.php/KELPS>
- The LPS group at Imperial College: <https://lps.doc.ic.ac.uk>
- The RuleML 2017 LPS tutorial and the CLOUT 2017 workshop slides, in
  `legacy_lps1/doc/`.
- `docs/project/historical/Combining Logic Programming and Imperative Programming in
  LPS`.

**This implementation**

- [`glossary.md`](glossary.md) — the terms of these documents.
- [`plan-of-record.md`](https://github.com/LogicalContractsOrg/lps2/blob/main/docs/project/plan-of-record.md) — the development plan: the engine, the
  agent, and the other input languages.
- [`selection-spec.md`](https://github.com/LogicalContractsOrg/lps2/blob/main/docs/dev/semantics/selection-spec.md) — the twenty rules that say where
  the engine has a choice, and which choice it makes.
- [`conformance_lps2.md`](https://github.com/LogicalContractsOrg/lps2/blob/main/docs/dev/conformance/conformance_lps2.md) — LPS2 measured against the
  test recordings of LPS1.
- [`le-for-lps.md`](le-for-lps.md) — Logical English, for the same
  language.
