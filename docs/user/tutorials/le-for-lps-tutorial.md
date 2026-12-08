# Learning Logical English for LPS

*Kind: tutorial · Audience: newcomers, often lawyers or policy officers · Status: current (checked 2026-12-08)*

Logical English for LPS is the language in which the twins of contracts and
processes are written: English sentences, in a few fixed shapes, that say what
can happen, what changes when it happens, and what someone must do in
response. LPS (Logic Production System) is the engine that runs these
sentences cycle by cycle, so a run shows a history: who did what, and when.
Ordinary Logical English, the language of LE2, has no time in it; it answers
questions about rules that always hold. The LPS form adds time, and so it can
describe obligations, deadlines and the order of events.

We work through three small programs from the editor's examples. A fire
introduces the four main kinds of sentence. A bank transfer adds values that
change and rules that refuse a transaction. An escrow agreement, with a buyer,
a seller and an agent, puts these together as a contract, and we add a
deadline to it. In each part you open the program, run it, read the result,
ask why something happened, and then change the program and run it again.

You need no programming experience. The words that LPS uses for its ideas
(*fluent*, *event*, *action*, *reactive rule*) are defined at first use, and
the [glossary](../reference/glossary.md) has all of them.

## Contents

1. [Before you start](#1-before-you-start)
2. [A fire: the four kinds of sentence](#2-a-fire-the-four-kinds-of-sentence)
3. [A bank transfer: values that change, and rules that refuse](#3-a-bank-transfer-values-that-change-and-rules-that-refuse)
4. [An escrow agreement: a contract with a deadline](#4-an-escrow-agreement-a-contract-with-a-deadline)
5. [What you have learned](#5-what-you-have-learned)
6. [Where to go next](#6-where-to-go-next)

---

## 1. Before you start

The examples run in your browser at <https://lps2.logicalcontracts.com/ide>, a
public copy of the editor. You do not have to install anything.

If you run LPS2 on your own computer, it needs a copy of LE2 to read
Logical English (LPS2's `README.md` says how):

```sh
LPS_LE2_LIB=/path/to/LogicalEnglish2 ./lps ide
```

The editor is then at <http://localhost:3060/ide>. The same programs also run
from the command line, and the outputs printed in this tutorial come from
these commands:

```sh
./lps run examples/le/fire_simple.le
./lps explain examples/le/fire_simple.le --ask "why(happened(eliminate), 2)"
```

The editor shows the same answers, with links to the lines of your program
(see [Using the editor](../guide/ide.md)).

---

## 2. A fire: the four kinds of sentence

### 2.1 Open the program

1. Open the editor.
2. Select **File ▸ Open example from server…**.
3. In the folder **Logical English**, double-click `fire_simple.le`.

The program opens in the left column. It is the whole program:

<!-- from: examples/le/fire_simple.le -->
```
the target language is: lps.

% The smallest interesting reactive rule.
% Source: legacy_lps1/examples/CLOUT_workshop/fireSimple.pl

the maximum time is 5.

the events are:
    the fire is dealt with; known as deal_with_fire.

the actions are:
    the fire is eliminated; known as eliminate.
    everybody escapes; known as escape.

the fluents are:
    there is a fire; known as fire.

the knowledge base fire includes:

initially there is a fire.

if there is a fire at a first time
then the fire is dealt with from the first time to a second time.

the fire is dealt with from a first time to a second time if
    the fire is eliminated from the first time to the second time.

the fire is dealt with from a first time to a second time if
    everybody escapes from the first time to the second time.

when the fire is eliminated
then it is not the case that there is a fire.
```

Read it from the top. The first line, `the target language is: lps.`, makes the
document a program that runs over time; without it, the same file would be
ordinary, timeless Logical English, and the lines starting with `%` are
comments in both.

`the maximum time is 5.` stops the run after five *cycles*. A cycle is one
turn of the engine: it takes in what happened, updates the facts, and decides
what to do next. Time in LPS is the cycle number: 1, 2, 3, and so on.

The three lists that follow declare the program's words, one sentence pattern
per line:

- A *fluent* is a fact that is true for a while: it starts, stays true, and can
  stop. `there is a fire` is the only fluent here.
- An *action* is something the program itself does. Here there are two:
  `the fire is eliminated` and `everybody escapes`.
- An *event* is something that happens from one moment to the next. Here
  `the fire is dealt with` is a *composite event*, an event made of other
  events, which the two rules in the middle of the program define.

`; known as fire` gives each pattern a short name. The engine uses this name in
its explanations, so `the fire is eliminated` shows up there as `eliminate`.

After `the knowledge base fire includes:` come the sentences that do the work:

- `initially there is a fire.` says how the run starts.
- `if … then …` is a *reactive rule*: when the `if` part is true, the program
  must make the `then` part happen. Here, if there is a fire, the fire must be
  dealt with.
- The two sentences that start `the fire is dealt with … if` give two ways of
  dealing with the fire: eliminate it, or let everybody escape. The engine
  tries them in the order written.
- `when … then …` is a *causal law*: it says what an event changes. When the
  fire is eliminated, there is no longer a fire.

The words `a first time` and `a second time` name moments, so that a sentence
can relate them: the fire is dealt with from the moment it was noticed to the
next one.

### 2.2 Run it

1. Click **Run**, at the top of the window.

The status line next to **Run** says
`success after 6 cycles · reached maxTime(5)`, followed by the time the run
took: the run stopped because it reached the maximum time, not because of a
problem.

2. Select the **Timeline** tab in the right column, if it is not already
   selected.

The timeline has one row for each fluent and one row of dots for the actions.
Its labels are your own sentences. You see:

- a bar for `there is a fire` over cycle 1 only;
- a green dot for `the fire is eliminated` on the line between cycles 1 and 2.

The command line shows the same run as a list, one line per cycle:

<!-- output of: ./lps run examples/le/fire_simple.le -->
```
fluents/0        [fire]
fluents/1        [fire]
events/2         [eliminate]
composites/2     [happens(deal_with_fire,1,2)]

success (success)
```

So in cycle 1 there is a fire; the reactive rule asks for the fire to be dealt
with; the engine chooses the first way, elimination, which happens from 1 to
2; and the causal law ends the fire. A green dot means an action that the
program chose to do. The composite event does not show unless you select the
**composite events** box next to the cycle slider.

### 2.3 Ask why

1. Right-click the green dot of `the fire is eliminated`.

A dialog opens with the question `why(happened(eliminate), 2)`, "why did
`eliminate` happen at cycle 2?", and its answer:

<!-- output of: ./lps explain examples/le/fire_simple.le --ask "why(happened(eliminate), 2)" -->
```
[happened]
eliminate occurred from cycle 1 to 2 — committed while resolving goals in the previous cycle
  while resolving the composite event deal_with_fire at src(examples/le/fire_simple.le,25,0,le) — from 1 to 2
  from the goal created by a reactive rule (goal 1) — consequent [happens(deal_with_fire,1,A)]
    rule at src(examples/le/fire_simple.le,22,0,le) — if [holds(fire,A)] then ...
```

Read it from the top down: the fire was eliminated as a way of dealing with
the fire (the definition at line 25), and dealing with the fire was required by
the reactive rule at line 22, because there was a fire. In the dialog, each
`src(…)` is shown as "line 25" or "line 22", with your sentence under it.

2. Click **line 22** in the answer.

The dialog closes, and the editor selects the reactive rule.

### 2.4 Change the program: forbid one way

Suppose the fire cannot be eliminated. We say so with a third kind of rule, an
*integrity constraint*: a sentence that starts `it must not be true that` and
names something that must never happen.

1. Go to the end of the program.
2. Add an empty line, then this sentence (it becomes line 34):

   ```
   it must not be true that the fire is eliminated.
   ```

3. Click **Run**.

The timeline is now different. The bar of `there is a fire` runs through the
whole run, and there is a green dot for `everybody escapes` between each pair
of cycles:

<!-- output of: ./lps timeline fire_simple.le, with the constraint added -->
```
cycles 0..5
  fire                                   [interval(0,5)]
  events                                 [cell(2,[escape]),cell(3,[escape]),cell(4,[escape]),cell(5,[escape])]
  of which actions                       [cell(2,[escape]),cell(3,[escape]),cell(4,[escape]),cell(5,[escape])]
  composites                             [cell(2,[happens(deal_with_fire,1,2)]),cell(3,[happens(deal_with_fire,2,3)]),cell(4,[happens(deal_with_fire,3,4)]),cell(5,[happens(deal_with_fire,4,5)])]
```

This is the command line's summary of a run: each fluent with the intervals in
which it held, and each event with the cycle at whose start it ended.

The engine could not use the first way of dealing with the fire, so it used the
second. Because nothing ends the fire, the reactive rule applies again in every
cycle, and everybody escapes again in every cycle.

4. Right-click the first green dot of `everybody escapes`.
5. In the lower part of the dialog, select **did not happen**, type `eliminate`
   in the box, and click **Why not?**.

The answer names your constraint:

```
[blocked_by_denial]
eliminate did not occur at cycle 2
  a denial blocked eliminate — false [happens(eliminate,1,2)]
    denial at src(fire_simple.le,34,0,le)
```

A *denial* is the engine's name for an integrity constraint. A question about
something that did *not* happen is often the important one, and the dialog
always offers it ([Asking why](../guide/ide.md#asking-why) lists the possible
answers).

6. Delete the constraint and the empty line before it, so that the program is
   as it was.

### 2.5 Add a reactive rule

Now we make the program do something new: after the fire is eliminated, the
fire brigade writes a report. A new action needs a declaration and a rule.

1. In `the actions are:`, add a third line:

   ```
       the fire brigade writes a report; known as write_report.
   ```

2. At the end of the program, add an empty line and this reactive rule:

   ```
   if the fire is eliminated from a first time to a second time
   then the fire brigade writes a report from the second time to a third time.
   ```

3. Click **Run**.

The timeline has a second green dot, for `the fire brigade writes a report`, on
the line between cycles 2 and 3: the report comes after the elimination, as the
times in the rule say. Right-click the dot, and the answer gives the new rule
as the reason:

```
[happened]
write_report occurred from cycle 2 to 3 — committed while resolving goals in the previous cycle
  from the goal created by a reactive rule (goal 4) — consequent [happens(write_report,2,A)]
    rule at src(fire_simple.le,35,0,le) — if [happens(eliminate,A,B)] then ...
```

If you leave out the declaration of step 1, the editor marks the new rule with
a warning (`undeclared_name`) and the run stops with an error, because the
engine does not know what kind of thing the report is. Every sentence in a
rule must match a declared pattern.

To see what the engine makes of a sentence, right-click it and select **See
PROLOG**. For the causal law of the fire, the dialog shows its internal form,
`terminated(happens(eliminate, A, B), fire, []).`: the event `eliminate`
terminates the fluent `fire`. You never need to read this form, but it is there
if you want it.

---

## 3. A bank transfer: values that change, and rules that refuse

### 3.1 Open the program

1. Select **File ▸ Open example from server…**.
2. In the folder **Logical English**, double-click `bank_transfer.le`.

The program opens in a second tab. It is the whole program:

<!-- from: examples/le/bank_transfer.le -->
```
the target language is: lps.

% The canonical "contract" shape: an obligation that fires on a transfer.
% Source: legacy_lps1/examples/CLOUT_workshop/bankTransfer.pl

the maximum time is 10.

the actions are:
    *a payer* transfers *an amount* to *a payee*; known as transfer.

the fluents are:
    the balance of *a person* is *an amount*; known as balance.

the knowledge base bank transfer includes:

initially the balance of bob is 0
    and the balance of fariba is 100.

if fariba transfers an amount to bob from a first time to a second time
    and the balance of bob is a second amount at the second time
    and the second amount >= 10
then bob transfers 10 to fariba from the second time to a third time.

if bob transfers an amount to fariba from a first time to a second time
    and the balance of fariba is a second amount at the second time
    and the second amount >= 20
then fariba transfers 20 to bob from the second time to a third time.

when a payer transfers an amount to a payee
then the balance of the payee that is a number becomes number + amount
    and the balance of the payer that is a second number becomes second number - amount.

it must not be true that
    a payer transfers an amount to a payee from a first time to a second time
    and the balance of the payer is a second amount at the first time
    and the second amount < the amount.

it must not be true that
    a payer transfers an amount to a payee from a first time to a second time
    and the payer transfers a second amount to a second payee from the first time to the second time
    and the payee is different from the second payee.

it must not be true that
    a payer transfers an amount to a payee from a first time to a second time
    and a second payer transfers a second amount to the payee from the first time to the second time
    and the payer is different from the second payer.

scenario one is:
    fariba transfers 10 to bob from 1 to 2.
```

Three things are new in this program.

**Patterns with slots.** `*a payer* transfers *an amount* to *a payee*` has
three slots, marked with asterisks. In a rule, each slot is filled with a name
(`fariba`, `bob`), a number, or a word such as `a payer` that stands for any
payer. The fluent `the balance of *a person* is *an amount*` holds one value
for each person.

**A causal law that changes a value.** `the balance of the payee that is a
number becomes number + amount` reads the old balance, calls it *number*, and
replaces it with the new one. One transfer changes two balances, joined by
`and`.

**A scenario.** `scenario one is:` lists events that come from outside the
program, each with its time: Fariba transfers 10 to Bob from 1 to 2. The two
reactive rules then make the parties answer each other: when Fariba pays Bob
and Bob has at least 10, Bob pays 10 back; when Bob pays Fariba and Fariba has
at least 20, Fariba pays 20.

The three integrity constraints say when a transfer is not allowed: a payer
cannot pay more than the balance, cannot pay two payees at once, and a payee
cannot receive from two payers at once. They act as the *preconditions* of a
transfer, which the engine checks before it lets a transfer happen.

### 3.2 Run it

1. Click **Run**.

The status line says `success after 11 cycles · reached maxTime(10)`. The
timeline has a row for each balance that occurred, with a short bar each time
the balance held. The first dot is amber: Fariba's transfer came from the
scenario, so it is an *observation*, shown in the events row. All the other
dots are green, in the actions row: the transfers that the reactive rules made
the parties do. The run, as a list:

<!-- output of: ./lps run examples/le/bank_transfer.le -->
```
fluents/0        [balance(bob,0),balance(fariba,100)]
fluents/1        [balance(bob,0),balance(fariba,100)]
events/2         [transfer(fariba,10,bob)]
fluents/2        [balance(bob,10),balance(fariba,90)]
events/3         [transfer(bob,10,fariba)]
fluents/3        [balance(fariba,100),balance(bob,0)]
events/4         [transfer(fariba,20,bob)]
fluents/4        [balance(bob,20),balance(fariba,80)]
events/5         [transfer(bob,10,fariba)]
fluents/5        [balance(fariba,90),balance(bob,10)]
events/6         [transfer(fariba,20,bob)]
fluents/6        [balance(bob,30),balance(fariba,70)]
events/7         [transfer(bob,10,fariba)]
fluents/7        [balance(fariba,80),balance(bob,20)]
events/8         [transfer(fariba,20,bob)]
fluents/8        [balance(bob,40),balance(fariba,60)]
events/9         [transfer(bob,10,fariba)]
fluents/9        [balance(fariba,70),balance(bob,30)]
events/10        [transfer(fariba,20,bob)]
fluents/10       [balance(bob,50),balance(fariba,50)]

success (success)
```

One transfer from outside started a chain of obligations that goes on until
the maximum time stops it: at the end Bob has 50 and Fariba has 50.

### 3.3 Ask why a balance holds

1. Move the cycle slider to cycle 2.
2. Right-click the bar of `the balance of bob is 10`.

```
[holds]
balance(bob,10) holds at cycle 2
  set at cycle 1 and has persisted since — by happens(transfer(fariba,10,bob),1,2)
    updated causal law at src(examples/le/bank_transfer.le,29,0,le) — updated(happens(transfer(A,B,C),D,E),balance(C,F),F-G,[G is F+B])
```

The balance is 10 because Fariba's transfer from 1 to 2 changed it, by the
causal law at line 29. Click **line 29** to go there.

### 3.4 Change an event

1. In the scenario, change `fariba transfers 10 to bob` to
   `fariba transfers 5 to bob`.
2. Click **Run**.

The timeline now has a single amber dot, and no green ones. Bob's balance
becomes 5 and Fariba's 95, and they stay so until the end:

```
fluents/0        [balance(bob,0),balance(fariba,100)]
fluents/1        [balance(bob,0),balance(fariba,100)]
events/2         [transfer(fariba,5,bob)]
fluents/2        [balance(bob,5),balance(fariba,95)]
fluents/3        [balance(bob,5),balance(fariba,95)]
…
fluents/10       [balance(bob,5),balance(fariba,95)]

success (success)
```

Bob's rule asks for a balance of at least 10, so he owes nothing, and the chain
never starts.

3. Change the amount back to 10 before you go on.

### 3.5 Add a second scenario: a transfer that is refused

A program can have several scenarios, to try the same rules on several
histories.

1. At the end of the program, add:

   ```
   scenario overdrawn is:
       bob transfers 5 to fariba from 1 to 2.
   ```

2. In the list next to **Run**, select **overdrawn**.
3. Click **Run**.

Bob has nothing, so the first constraint refuses his transfer. The timeline
shows the event crossed out in red, and the balances do not change. Right-click
the crossed-out event:

```
[refused_by_constraint]
transfer(bob,5,fariba) did not occur at cycle 2
  it was observed and refused: an integrity constraint held in the state it arrived in — false [happens(transfer(bob,5,fariba),1,2),holds(balance(bob,0),1),0<5]
    denial at src(bank_transfer.le,33,0,le)
```

The answer gives the constraint (line 33) and the values that made it apply:
Bob's balance was 0, and 0 is less than 5. In a contract on a blockchain, the
same thing is a transaction that is reverted.

From the command line, `--scenario overdrawn` selects the scenario. Without a
selection the run uses the first scenario, and the editor warns that the
document has more than one.

The bank transfer also has a timeless reading. Select **View ▸ Legal view: who
may do what (Logical English)**: it opens, in a new tab, a Logical English
program without time that says, for example, when a payer may transfer an
amount to a payee.

---

## 4. An escrow agreement: a contract with a deadline

### 4.1 Open the program

1. Select **File ▸ Open example from server…**.
2. In the folder **Logical English**, double-click `escrow.le`.

A buyer pays money to an escrow agent, who holds it until the buyer accepts or
rejects the goods. The whole program:

<!-- from: examples/le/escrow.le -->
```
the target language is: lps.

% Multi-party obligations: buyer, seller and an escrow agent.
% Source: legacy_lps1/examples/CLOUT_workshop/Escrow.pl
% Covers: several events, guarded causal laws, the "to a time" suffix on an
% event that has already been observed (docs/user/reference/le-for-lps.md, the conditions).

the maximum time is 10.

the events are:
    *a buyer* opens an escrow with *a seller* for *a value*; known as create_escrow.
    *a buyer* deposits *a value*; known as deposit.
    *a buyer* receives the goods; known as received_goods.
    *a buyer* accepts the goods; known as accept_goods.
    *a buyer* rejects the goods; known as reject_goods.

the actions are:
    the escrow agent authorises shipping; known as authorise_shipping.
    *a party* is paid *a value*; known as pay.

the fluents are:
    *a buyer* has an escrow with *a seller* for *a value*; known as escrow.
    the balance of *an entity* is *a value*; known as balance.

the knowledge base escrow includes:

when a buyer opens an escrow with a seller for a value
    and it is not the case that a second buyer has an escrow with a second seller for a second value
then the buyer has an escrow with the seller for the value.

when a buyer deposits a value
    and the buyer has an escrow with a seller for the value
then the balance of the buyer is the value.

it must not be true that
    a buyer deposits a value from a first time to a second time
    and the balance of the buyer is a second value at the first time.

it must not be true that
    a buyer deposits a value from a first time to a second time
    and a second buyer has an escrow with a seller for a second value at the first time
    and the buyer is different from the second buyer.

it must not be true that
    a buyer deposits a value from a first time to a second time
    and it is not the case that the buyer has an escrow with a seller for a second value at the first time.

if a buyer deposits a value from a first time to a second time
then the escrow agent authorises shipping from the second time to a third time.

if a buyer receives the goods from a first time to a second time
    and the buyer accepts the goods to a third time
    and the buyer has an escrow with a seller for a value at the third time
then the seller is paid the value from the third time to a fourth time.

if a buyer receives the goods from a first time to a second time
    and the buyer rejects the goods to a third time
    and the buyer has an escrow with a seller for a value at the third time
then the buyer is paid the value from the third time to a fourth time.

when a party is paid a value
    and the balance of an entity is the value
then it is not the case that the balance of the entity is the value.

it must not be true that
    a party is paid a value from a first time to a second time
    and it is not the case that the balance of an entity is the value at the first time.

% The first observation arrives at cycle 2: an event observed "from 0 to 1"
% falls before the first cycle the engine runs, and this scenario did nothing.
scenario one is:
    bob opens an escrow with miguel for 1600 from 1 to 2.
    bob deposits 1600 from 2 to 3.
    bob receives the goods from 4 to 5.
    bob rejects the goods from 6 to 7.
```

Each clause of the agreement is one sentence, of a kind you already know:

- Two causal laws open the escrow and record the deposit. Each has a condition
  after `and`: a deposit counts only when the buyer has an escrow for that
  value.
- Three constraints are the preconditions of a deposit: no second deposit, no
  deposit while another buyer has an escrow, no deposit without an escrow.
- Three reactive rules are the obligations: after a deposit, the agent
  authorises shipping; after the goods arrive and the buyer accepts them, the
  seller is paid; if the buyer rejects them, the buyer is paid back.
- The last causal law and constraint empty the balance when someone is paid,
  and forbid a payment when there is nothing to pay.

`the buyer accepts the goods to a third time` names only the moment when the
acceptance ends; it may come any time after the goods arrive
([the reference, §5](../reference/le-for-lps.md#5-the-prospective-form), has
the full story of this form).

### 4.2 Run it

1. Click **Run**.

The status line says `success after 11 cycles · reached maxTime(10)`. On the
timeline, the amber dots are Bob's four events from the scenario, and two green
dots are what the contract made happen: `the escrow agent authorises shipping`
between cycles 3 and 4, and `bob is paid 1600` between cycles 7 and 8. The
summary from the command line:

<!-- output of: ./lps timeline examples/le/escrow.le -->
```
cycles 0..10
  balance(bob,1600)                      [interval(3,7)]
  escrow(bob,miguel,1600)                [interval(2,10)]
  events                                 [cell(2,[create_escrow(bob,miguel,1600)]),cell(3,[deposit(bob,1600)]),cell(4,[authorise_shipping]),cell(5,[received_goods(bob)]),cell(7,[reject_goods(bob)]),cell(8,[pay(bob,1600)])]
  of which actions                       [cell(4,[authorise_shipping]),cell(8,[pay(bob,1600)])]
  composites                             []
```

The balance of 1600 is held from cycle 3 to cycle 7, and ends when Bob is paid
back.

2. Right-click the dot of `bob is paid 1600`.

```
[happened]
pay(bob,1600) occurred from cycle 7 to 8 — committed while resolving goals in the previous cycle
  from the goal created by a reactive rule (goal 2) — consequent [happens(pay(bob,1600),7,A)]
    2 candidate rules match this consequent — ambiguous — reported rather than guessed
      rule at src(examples/le/escrow.le,51,0,le)
      rule at src(examples/le/escrow.le,56,0,le)
```

Both payment rules end in the same kind of sentence, `… is paid …`, and the
record of the run does not say which of the two asked for this payment. The
explanation lists both rules rather than guess. Here the rejection makes it the
second one, at line 56.

### 4.3 Change an event

1. In the scenario, change `bob rejects the goods from 6 to 7` to
   `bob accepts the goods from 6 to 7`.
2. Click **Run**.

The last green dot is now `miguel is paid 1600`: the seller is paid instead of
the buyer.

```
  events                                 [cell(2,[create_escrow(bob,miguel,1600)]),cell(3,[deposit(bob,1600)]),cell(4,[authorise_shipping]),cell(5,[received_goods(bob)]),cell(7,[accept_goods(bob)]),cell(8,[pay(miguel,1600)])]
```

3. Change `accepts` back to `rejects`.

### 4.4 Add a deadline

The agreement does not say what happens if the buyer never answers: the money
would stay with the agent for ever. We add a clause: if the buyer has not
answered three cycles after the goods arrive, the seller is paid. In a real
agreement a cycle could be a day, and the clause would read "within three
days".

1. Add this reactive rule before the comment that precedes `scenario one is:`
   (it starts at line 69):

   ```
   if a buyer receives the goods from a first time to a second time
       and a third time = the second time + 3
       and the buyer has an escrow with a seller for a value at the third time
       and the balance of the buyer is the value at the third time
   then the seller is paid the value from the third time to a fourth time.
   ```

   The rule names three moments: the goods arrive from the first time to the
   second, and the third time is three cycles after the second. The engine
   keeps the rule waiting until the third time, and then checks whether the
   money is still held.

2. At the end of the program, add a scenario in which the buyer stays silent:

   ```
   scenario silence is:
       bob opens an escrow with miguel for 1600 from 1 to 2.
       bob deposits 1600 from 2 to 3.
       bob receives the goods from 4 to 5.
   ```

3. Select **silence** in the list next to **Run**, and click **Run**.

The goods arrive at cycle 5, and three cycles later, between cycles 8 and 9,
Miguel is paid:

```
cycles 0..10
  balance(bob,1600)                      [interval(3,8)]
  escrow(bob,miguel,1600)                [interval(2,10)]
  events                                 [cell(2,[create_escrow(bob,miguel,1600)]),cell(3,[deposit(bob,1600)]),cell(4,[authorise_shipping]),cell(5,[received_goods(bob)]),cell(9,[pay(miguel,1600)])]
  of which actions                       [cell(4,[authorise_shipping]),cell(9,[pay(miguel,1600)])]
  composites                             []
```

4. Select **one** in the list, and click **Run**.

In the first scenario Bob rejects the goods at cycle 7 and is paid back at
cycle 8, so at the deadline there is no money left, and Miguel is not paid.
To confirm it:

5. Right-click any dot on the timeline.
6. In the dialog, change the cycle box to 9.
7. In the lower part, select **did not happen**, type `pay(miguel,1600)` in the
   box, and click **Why not?**.

```
[not_applicable]
pay(miguel,1600) did not occur at cycle 9
  it could not happen then: in the state at cycle 8, a constraint on it held — balance(A,1600) did not hold
    denial at src(escrow.le,65,0,le)
```

The constraint at line 65 forbids a payment when no balance is held, so the
deadline clause cannot pay the seller money that has already gone back to the
buyer.

---

## 5. What you have learned

A Logical English program for LPS has a few parts, always in the same order:

| Part | Example | What it does |
|---|---|---|
| `the target language is: lps.` | the first line | makes the document a program that runs over time |
| `the maximum time is …` | `the maximum time is 10.` | stops the run |
| declarations | `the actions are:`, `the events are:`, `the fluents are:` | name the sentence patterns, and say which kind each is |
| `initially …` | `initially there is a fire.` | the facts at the start |
| causal law | `when … then …` | what an event or action changes |
| reactive rule | `if … then …` | what must be done when something is true or happens |
| integrity constraint | `it must not be true that …` | what must never happen; it refuses an action or an event |
| scenario | `scenario one is:` | the events from outside, each with its time |

A rule that names times, `from a first time to a second time`, relates moments:
one thing after another, or a deadline a number of cycles later. A rule
without times reads everything at one moment. In the editor, **Run**, the
timeline, a right-click for *why*, and the *why not* box are enough to find out
what a program does and why.

---

## 6. Where to go next

- [Logical English for LPS](../reference/le-for-lps.md) is the reference: every
  construct, what the engine makes of it, and the table of the example
  programs. Its sections on [causal laws](../reference/le-for-lps.md#34-when--then---causal-laws),
  [reactive rules](../reference/le-for-lps.md#35-if--then---reactive-rules) and
  [programs that react to real time](../reference/le-for-lps.md#312-programs-that-react-to-real-time)
  continue where this tutorial stops.
- [Using the editor](../guide/ide.md) describes every pane and menu, and the
  live session, a run with no maximum time that receives events as they arrive.
- [How a program runs](how-lps-runs.md) gives the order in which the engine does
  things in each cycle, and why a run can fail. It uses the older, Prolog-like
  notation of LPS, as does [Learning LPS](lps-tutorial.md).
- The other programs in the **Logical English** folder, for example `token.le`
  and `fee_token.le`, a small token like those of a blockchain and a second one
  that extends it with a fee.
- Contracts from other systems, as Logical English for LPS:
  [Solidity](../integrations/solidity.md), [Daml](../integrations/daml.md) and
  [L4](../integrations/l4.md). Each guide shows a source contract next to its
  twin, written in the language you have just learned.
- For rules without time, such as a regulation that decides who is eligible,
  read LE2's tutorial,
  [A Gentle Introduction to Logical English 2](https://le2.logicalcontracts.com/docs/user/tutorials/intro-to-le/intro-to-le.md).
- The [glossary](../reference/glossary.md) defines every term.
