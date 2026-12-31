# How a program runs

*Kind: tutorial · Audience: programmers who have started Learning LPS · Status: current (checked 2026-12-31)*

This tutorial is about the order in which LPS (Logic Production System) does
things. A program says *what* must happen; the engine, the part of LPS2 that runs a
program, decides *when* each thing happens, and in which order. Readers who have
worked through the first sections of [Learning LPS](lps-tutorial.md) often ask the
same questions. Which rule goes first? Why did an action occur one cycle late? Why did
the run fail? Why did an action occur when its reason was gone? This tutorial answers
them with small programs that you can run.

We ran each program in this tutorial, and each trace is the text that the run
printed. The reference gives the same rules in short form, in
[`lps.md` §13a](../reference/lps.md#13a-how-a-program-runs-step-by-step), and
[`glossary.md`](../reference/glossary.md) defines the terms.

This tutorial often uses five words:

- A **fluent** is a fact that is true for a period of time, such as `waiting(ann)`.
- An **event** is something that occurs from one moment to the next and comes from
  outside the program. An **action** is like an event, but the program itself
  selects it.
- A **reactive rule** is a sentence of the form *if this is true, then make that
  occur*.
- A **goal** is what a reactive rule creates when it fires: something that the engine
  must make occur, and keeps working on until it is complete.

---

## Contents

1. [The clock](#1-the-clock)
2. [One cycle, in order](#2-one-cycle-in-order)
3. [Serving coffee, cycle by cycle](#3-serving-coffee-cycle-by-cycle)
4. ["Some time" and "now"](#4-some-time-and-now)
5. [Who goes first](#5-who-goes-first)
6. [A goal outlives its reason](#6-a-goal-outlives-its-reason)
7. [A choice of ways: composite events](#7-a-choice-of-ways-composite-events)
8. [Looking one step ahead](#8-looking-one-step-ahead)
9. [Events from outside come first](#9-events-from-outside-come-first)
10. [The same rules in Logical English](#10-the-same-rules-in-logical-english)
11. [When a run surprises you](#11-when-a-run-surprises-you)

---

## 1. The clock

In LPS, time is a count of **cycles**: 1, 2, 3, and more. The engine records the
initial state at time 0. The initial state is also the state of cycle 1.

An action that the engine selects in cycle 2 occurs **from 2 to 3**. The **trace**,
the record of a run, shows that action below `events/3`, and its effects below
`fluents/3`. So the cycle in which the engine selects an action is always one less
than the number of the trace line that shows it, and this difference is the usual
cause of confusion about "the cycle in which an action occurred".

## 2. One cycle, in order

In each cycle, the engine does eight things, always in this order.

1. The engine records the actions and events that occurred after the previous
   cycle.
2. The engine applies their effects to the state, with the causal laws (the
   sentences with `initiates`, `terminates` and `updates`).
3. The engine fires each reactive rule whose condition is now true, once for each
   way in which the condition is true. Each firing adds a goal.
4. The engine records the new state.
5. The engine receives the events from outside that it observed for the next step.
6. The engine works on each goal. **The goals from earlier cycles come first.** The
   engine selects an action when the goal reaches it, unless a `false` sentence
   prohibits the action. A prohibited action waits for a later cycle, if the goal
   lets it occur in a later cycle.
7. The engine checks the state that the selected actions would make against the
   `false` sentences. If that state would break one of them, the engine moves some
   actions to a later cycle.
8. The engine moves to the next cycle. It keeps each goal that is not complete.

The remaining sections of this tutorial show each of these steps.

## 3. Serving coffee, cycle by cycle

Open `examples/start/cafe.lps`, or type the program below into a new file.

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

When the run starts, Ann and Bob are waiting. The café opens between cycles 1 and 2,
and Carl arrives between cycles 2 and 3. The rule says: serve each person who is
waiting. The two `false` sentences are **preconditions**, sentences that prohibit an
action in some conditions. The first says: do not serve when the café is closed. The
second says: do not serve two people in the same cycle, because there is only one
coffee machine.

Run the program with `./lps run examples/start/cafe.lps`, or click **Run** in the
editor:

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

This is what the engine did in each cycle.

**Cycle 1.** Ann and Bob are waiting, so the rule fires twice, once for each of them,
and the engine has two goals: serve Ann, and serve Bob. Because the rule gives new
names, `T2` and `T3`, to the times of the serving, the serving can occur in any
cycle. The engine tries to serve Ann now, but the café is closed, so the first
precondition prohibits the serving and the goal for Ann waits. The goal for Bob waits
for the same reason. The engine selects no action, and receives the observed event
`opens` for the step from 1 to 2.

**Cycle 2.** `opens` occurred, so the café is open. The rule fires again for Ann and
for Bob, and the new goals ask for the same things as the waiting goals, so one
serving will satisfy two goals. The engine reaches the goal for Ann first and selects
`serve(ann)`. When it reaches the goal for Bob, the second precondition prohibits a
second serving in the same step, so Bob waits. The engine receives Carl's arrival
for the same step, from 2 to 3: the trace line `events/3 [arrives(carl),serve(ann)]`
shows the action and the observed event together.

**Cycle 3.** Bob and Carl are waiting. The goal for Bob dates from cycle 1, and the
goal for Carl from this cycle, so the engine tries Bob's goal first and serves Bob.
Carl waits.

**Cycle 4.** The engine serves Carl. **Cycles 5 and 6.** Nobody is waiting, and
`maxTime(6)` stops the run.

You can ask the engine about each of these things. To ask in the editor:

1. On the **Timeline**, right-click the serving of Ann.
2. In the dialog that opens, type the question into the *why not* box.

You can also ask the question from the command line:

```sh
./lps explain examples/start/cafe.lps --ask "why_not(happened(serve(bob)), 3)"
```

The answer names the precondition that stopped Bob's serving, and the other action
that the engine selected in the same step:

```
serve(bob) did not occur at cycle 3
  a denial blocked serve(bob) — false [happens(serve(ann),2,3),happens(serve(bob),2,3),ann\=bob]
    denial at src(examples/start/cafe.lps,39,0,internal)
```

In the question, the number 3 is the time at which the serving would *end*, the same
number as in the trace.

## 4. "Some time" and "now"

Change one line of the café program. Replace this line:

```prolog
then serve(P) from T2 to T3.
```

with this line:

```prolog
then serve(P) from T to T2.
```

Then run the program again:

```
fluents/0        [waiting(ann),waiting(bob)]
fluents/1        [waiting(ann),waiting(bob)]

failure (failure)
```

`T` is the time at which the rule's condition was true, so `from T to T2` says: serve
this person *in the cycle in which the rule fired*. In cycle 1 the café is closed, so
the precondition prohibits the serving, and the serving cannot move to a later
cycle. The engine must complete each goal that a reactive rule makes, and it cannot
complete this one, so it stops and the run ends with `failure`.

Now also remove the line `false serve(_), not open.`, and run the program again. The
run fails in cycle 1 again, because two servings are necessary in cycle 1 and the
other precondition lets only one occur.

Remember this lesson:

- **New time names in the consequent** (the "then" part of the rule), as in
  `from T2 to T3`, mean *as soon as possible*: a prohibited action waits for a later
  cycle.
- **The time of the antecedent** (the "if" part) **in the consequent**, as in
  `from T to T2`, means *now or never*: a prohibited action makes the run fail.

A deadline lies between these two forms. `then serve(P) from T2 to T3, T3 =< T + 3`
lets the serving wait, but for at most three cycles; if the deadline passes and the
goal is not complete, the run fails.

## 5. Who goes first

When several goals could act in the same cycle, and a precondition lets only some of
them do so, the engine tries the goals in this order:

1. The goal that has waited longest is first. This is why Bob went before Carl in
   cycle 3.
2. Among the goals made in the same cycle, the goal of the rule written first in the
   file is first. When one rule fires several times, its goals follow the order in
   which the engine finds the facts, which for facts in `initially` is the order in
   which you wrote them. This is why Ann went before Bob in cycle 2.

The next program has two rules and one precondition that keeps their actions apart:

```prolog
maxTime(4).

fluents  hungry, sleepy.
actions  eat, sleep.

initially hungry, sleepy.

eat   terminates hungry.
sleep terminates sleepy.

if hungry at T then eat   from T2 to T3.
if sleepy at T then sleep from T2 to T3.

false eat, sleep.
```

```
events/2         [eat]
events/3         [sleep]
```

If you exchange the two rules, sleep comes first:

```
events/2         [sleep]
events/3         [eat]
```

Both runs agree with everything that the program says. The precondition says that
something must wait; it does not say what. The order of the rules decides, and a
reader of the program may not notice that it does. **If the order is important,
write it in the program**, as a precondition that refers to the state:

```prolog
false sleep, hungry.
```

This precondition means: do not go to sleep hungry. With it, the program eats first,
in whichever order the two rules are written. In the same way, this precondition
makes the customer who has waited longest go first, when the fluent
`waiting_since(P, T)` records the time at which each customer started to wait:

```prolog
false serve(P), waiting_since(P, T1), waiting_since(_, T2), T2 < T1.
```

LPS1, the earlier implementation of LPS, tried its goals in another order, which
followed neither the file nor the age of the goals. Some programs written for LPS1
succeed only in that order, among them its version of the wolf, the goat and the
cabbage. A program can ask for it with this line, which LPS2 adds to each of the LPS1
examples when you open one:

```prolog
:- lps_engine(reactive, [order(lps1)]).
```

## 6. A goal outlives its reason

```prolog
maxTime(5).

fluents  dirty.
actions  mop, sweep.

initially dirty.

mop   terminates dirty.
sweep terminates dirty.

if dirty at T then mop   from T2 to T3.
if dirty at T then sweep from T2 to T3.

false mop, sweep.
```

```
fluents/0        [dirty]
fluents/1        [dirty]
events/2         [mop]
events/3         [sweep]
```

The two rules fire in cycle 1, so there are two goals: mop, and sweep. The
precondition lets only one of them occur in each cycle. The engine mops first,
because the rule for mopping is first in the file (see §5). The mopping ends
`dirty`, but the engine still sweeps, one cycle later.

The engine keeps a goal until it is complete or fails, and does not check again the
condition that created it. If the sweeping must occur only when the floor is dirty,
the consequent must say so and check the fluent again:
`then dirty at T2, sweep from T2 to T3`. If a condition in the consequent is false, the
goal waits until it is true.

The opposite also surprises people: a rule fires in each cycle in which its condition
is true, and adds goals each time. [Learning LPS
§7](lps-tutorial.md#7-intensional-fluents) shows an alarm that sounds in each cycle
for this reason.

## 7. A choice of ways: composite events

A **composite event** is a named event that other events define. It can have more
than one definition, and each definition is one way to do it.

```prolog
maxTime(4).

fluents  hungry, no_bread.
actions  make_toast, order_pizza.

initially hungry, no_bread.

eat from T1 to T2 if make_toast from T1 to T2.
eat from T1 to T2 if order_pizza from T1 to T2.

make_toast  terminates hungry.
order_pizza terminates hungry.

if hungry at T then eat from T2 to T3.

false make_toast, no_bread.
```

```
fluents/0        [hungry,no_bread]
fluents/1        [hungry,no_bread]
events/2         [order_pizza]
composites/2     [happens(eat,1,2)]
fluents/2        [no_bread]
```

The engine tries the definitions in the order of the file. The precondition
prohibits the toast, so the engine orders the pizza, in the same cycle.

The engine does not complete one definition before it starts the next: it works on
all the definitions at the same time and keeps the first one that completes. When a
definition has more than one step, several definitions can start:

```prolog
maxTime(4).

actions  make_toast, butter_toast, order_pizza.

eat from T1 to T3 if make_toast from T1 to T2, butter_toast from T2 to T3.
eat from T1 to T2 if order_pizza from T1 to T2.

if true at 1 then eat from T2 to T3.
```

```
events/2         [make_toast,order_pizza]
composites/2     [happens(eat,1,2)]
```

In cycle 1, the engine starts both ways to eat: it makes toast, *and* it orders a
pizza. The pizza completes the meal first, so the engine does not butter the toast.
If two ways must not start together, prohibit that with a precondition, as in the
first program of this section.

## 8. Looking one step ahead

A `false` sentence can be about the state that an action would make. The ending
`pour to T` means "a pouring that ends at T", so the engine reads the sentence's
fluents in the state after the pouring.

```prolog
maxTime(6).

fluents  cups(_).
actions  pour.

initially cups(0).

pour updates Old to New in cups(Old) if New is Old + 1.

if cups(N) at T, N < 5 then pour from T2 to T3.

false cups(N) at T, N > 2, pour to T.
```

```
fluents/1        [cups(0)]
events/2         [pour]
fluents/2        [cups(1)]
events/3         [pour]
fluents/3        [cups(2)]
fluents/4        [cups(2)]
fluents/5        [cups(2)]
fluents/6        [cups(2)]
```

In cycle 3, the engine selects a third pouring, calculates the next state,
`cups(3)`, and finds that this state would break the `false` sentence. So it goes
back and moves the pouring to a later cycle. The goal waits until the run ends, and
the run still ends with `success`: a goal that waits for ever is not an error.

## 9. Events from outside come first

The engine receives the events from outside before it selects its own actions for
the same step. So when a precondition is about an event and an action together, it
stops the action, never the event.

```prolog
maxTime(4).

fluents  needed.
events   power_cut.
actions  start_machine.

initially needed.

observe power_cut from 1 to 2.

start_machine terminates needed.

if needed at T then start_machine from T2 to T3.

false start_machine, power_cut.
```

```
fluents/1        [needed]
events/2         [power_cut]
fluents/2        [needed]
events/3         [start_machine]
```

In cycle 1, the engine already knows about the power cut for the step from 1 to 2,
so it does not start the machine in that step, and the machine starts one cycle
later.

A precondition can also refuse an observed event, if it prohibits that event itself.
[`lps.md` §10](../reference/lps.md#10-constraints-and-preconditions) shows what a
refused event looks like.

## 10. The same rules in Logical English

A program in Logical English runs in exactly the same way, but be careful with one
habit of Logical English: a conclusion with no time of its own gets the time of the
conditions. This is the "now or never" of §4:

```
    if the guest is waiting
    then the guest enters.
```

If a constraint prohibits the entry in the cycle in which the rule fires, the run
fails. To let the conclusion wait, give it its own times:

```
    if the guest is waiting at a first time
    then the guest enters from a second time to a third time.
```

[`le-for-lps.md` §3.5](../reference/le-for-lps.md#35-if--then---reactive-rules)
gives the two forms, and says when the conclusions start if a condition is an event:
at the moment when the event ends.

## 11. When a run surprises you

Ask these questions, in this order.

1. **Which cycle do I examine?** The engine selected an action on the line
   `events/N` in cycle N−1. It used the state on the line `fluents/N−1` (§1).
2. **Did the rule fire?** A condition about an event needs `from … to …`, not
   `at` ([Learning LPS §16](lps-tutorial.md#16-ten-mistakes-that-are-easy-to-make)).
   Ask `why_not(happened(A), T)`.
3. **Did a precondition prohibit the action?** The answer to `why_not` names the
   `false` sentence and the other actions of the same step (§3).
4. **Could the action wait?** An action with new time names can wait; one with the
   time of the antecedent cannot, and makes the run fail (§4).
5. **Did two goals compete?** The goal that has waited longest goes first, and then
   the goal of the rule written first. If the order is important, write it as a
   precondition (§5).
6. **Does an old goal continue to work?** The engine keeps a goal after its reason
   is gone (§6).
7. **Did more than one way to do something start?** The engine works on the
   definitions of a composite event at the same time (§7).

The developers' document `docs/dev/semantics/selection-spec.md` describes each of
the engine's choices, with the reasons.

