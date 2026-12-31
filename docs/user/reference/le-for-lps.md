# Logical English for LPS — the surface language

*Kind: reference · Audience: users, developers · Status: current (2026-12-20)*

This document describes the language in which the programs of `examples/le/`
are written. Those programs belong to LPS2, the second version of LPS (Logic
Production Systems). The part of LE2 (Logical English, version 2) that reads
the language is `le_lps.pl`. The description is kept with LPS2, as is
`docs/dev/le-lps-interface.md`, and LogicalEnglish2 links to both instead of
keeping copies.

Each construct described here corresponds to one of the terms that the engine
uses internally, listed in `docs/dev/le-lps-interface.md` §5, and each is used
by a program in `examples/le/`.

**Contents**

- [Logical English for LPS — the surface language](#logical-english-for-lps--the-surface-language)
  - [0. Where this came from](#0-where-this-came-from)
  - [1. The shape of a document](#1-the-shape-of-a-document)
    - [1.1 `extends` — a knowledge base built on others](#11-extends--a-knowledge-base-built-on-others)
    - [1.2 `includes these scenarios:` — scenarios in a different file](#12-includes-these-scenarios--scenarios-in-a-different-file)
    - [1.3 Three ways to use the text of a different file](#13-three-ways-to-use-the-text-of-a-different-file)
  - [2. Declarations](#2-declarations)
    - [`; known as f`](#-known-as-f)
    - [`; 0 by default`](#-0-by-default)
    - [`the constants are:`](#the-constants-are)
    - [`the functions are:`](#the-functions-are)
  - [3. Sentences](#3-sentences)
    - [3.1 Temporal suffixes](#31-temporal-suffixes)
    - [3.2 `initially`](#32-initially)
    - [3.3 Timeless facts and rules](#33-timeless-facts-and-rules)
    - [3.4 `when … then …` — causal laws](#34-when--then---causal-laws)
    - [3.5 `if … then …` — reactive rules](#35-if--then---reactive-rules)
    - [3.6 Intensional fluents and composite events](#36-intensional-fluents-and-composite-events)
    - [3.7 `it must not be true that …` — integrity constraints](#37-it-must-not-be-true-that---integrity-constraints)
    - [3.8 `the goal is that …` — planning](#38-the-goal-is-that---planning)
    - [3.9 Observations](#39-observations)
    - [3.10 Budgets, and the size of a whole number](#310-budgets-and-the-size-of-a-whole-number)
    - [3.11 `display`](#311-display)
    - [3.12 Programs that react to real time](#312-programs-that-react-to-real-time)
  - [4. Conditions](#4-conditions)
    - [4.1 The constructs from the wordings of policies and laws](#41-the-constructs-from-the-wordings-of-policies-and-laws)
  - [5. The prospective form](#5-the-prospective-form)
  - [6. The programs](#6-the-programs)
  - [7. What is out of scope, and why](#7-what-is-out-of-scope-and-why)
  - [8. What has no LPS reading is refused](#8-what-has-no-lps-reading-is-refused)

---

## 0. Where this came from

The language is not a new invention. The older files contain an earlier version
of Logical English for LPS, by the same author, with three programs written in
it:

```
legacy_lps1/examples/CLOUT_workshop/RockPaperScissors-Minimal-en.pl
legacy_lps1/examples/CLOUT_workshop/RockPaperScissorsBaseEN.pl
legacy_lps1/examples/CLOUT_workshop/RockPaperScissorsEthereumFEn.pl
```

These three programs settle by example what `docs/project/plan-of-record.md`
§I.9.3 could only assume. The constructs in this document are taken from them;
what changed is the way they are written.

The three programs are in LE1, the first version of Logical English. In LE1, a
template (the pattern of a sentence) is only a sequence of words, and
`known as f` connects that sequence to the name that the engine uses. In LE2,
by contrast:

- the arguments of a template are marked with `*variable*` slots;
- the kind of thing in each slot is inferred from the slot's first noun;
- a template can carry more information after a `;`.

This document rewrites each sentence of the three programs in the LE2 style.

The three programs also settle two questions that had been open:

- **Both ways of writing time are used, and each has a purpose.** A rule that
  says "whenever this happens" (`when … then …`) leaves the time out. A rule
  that must relate two moments names them (`… at a first time`). The older,
  Prolog-like way of writing an LPS program makes exactly the same distinction.
- **Words such as *first* and *second* give a time a name.** With
  `a first time`, `the first time` and `a second time`, a sentence introduces
  two different times and then refers back to each. LE2 already reads these
  words that way.

`at step 3` is choice (b) of §I.9.3. None of the three programs uses it, and it is
not part of this language.

---

## 1. The shape of a document

```
the target language is: lps.

the maximum time is 5.

the events are:
    *a player* inputs *a choice* and *an amount*; known as inputs.

the actions are:
    *a player* gets *a prize*; known as pay.

the fluents are:
    *a player* has played *a choice*; known as played.
    the reward is *an amount*; known as reward.
    the game is over; known as gameOver.

the templates are:
    *a choice* beats *another choice*.

the knowledge base rock paper scissors includes:

    initially the reward is 0.

    scissors beats paper.
    …

scenario one is:
    miguel inputs rock and 1000 from 1 to 2.
```

The line `the target language is: lps.` makes a `.le` document an LPS program.
Without it, the document is ordinary Logical English: the sentences of §3 are
not available, and `the fluents are:` is just one more section of templates, as
in any other document.

The file name still ends in `.le`, because the first line already says which
kind of document it is. With one file extension, the editor needs only one
language name, one set of colour rules, and one helper program that checks the
text as you type. `docs/project/plans/le_lps_design.md` §2 gives the full
argument, and the test that would justify a separate `.leps` extension.

### 1.1 `extends` — a knowledge base built on others

```
the knowledge base fee token extends token.

the knowledge base fee token includes:

initially the balance of alice is 100.

this law replaces law credit of token.
when a sender transfers an amount to a recipient
then the balance of the recipient that is a second amount becomes second amount + amount - 1
    and the balance of the treasury that is a third amount becomes third amount + 1.
```

A knowledge base is the set of rules and facts that a document defines; a base
is a knowledge base that another document extends. A base is named in the same
way as any other resource that a document includes (LE2 `language.md` §14),
either as:

- a path from the document's folder, without the `.le` extension, or
- a URL (a web address).

The same rule decides whether the system may read a base: a base on this
computer must be in the document's folder or a folder below it. A translator
from another system into Logical English copies the bases, and the libraries,
next to the program that it writes.

A document gets from its base the templates, the laws, the constraints and the
timeless rules. It never gets the base's `initially` sentences, settings,
scenarios or queries, because those describe one particular case, not the
agreement. The bases of a base come with it, and a base reached by two routes is
read once.

- **Constraints add up.** A document that extends a base can add constraints,
  but cannot remove a constraint of the base without naming it.
- **To replace a law, name it.** The base labels the law with `rule credit:`
  before its `when …` sentence (or before an `it must not be true that …`
  sentence). The extending document then writes
  `this law replaces law credit of token.` (or
  `this constraint replaces constraint … of …`) immediately before the law that
  replaces it. Here `token` is the base's name: the name in the `extends` line,
  or the name of the base's knowledge base. The system then ignores the base's
  law, and the checker reports the replacement as the warning `lps_replaces`, so
  a replacement is permitted but always reported. A replacement that gives a
  wrong name is an error.
- **A conflict without a label is an error.** Two laws conflict when a law of
  the document changes the same entry on the same action as a law of a base.
  Both would apply, which the author of a document that restates a law almost
  never wants, so the checker reports `lps_extends_clash`.

LPS2 runs one program that contains all the bases, but each law keeps the name
of its file and its location in it, so an explanation can say which base a law
came from. The legal view (`le_lps_legal.pl`) is made from that combined program
and has a line naming the bases. A document given as text only, with no file,
has no folder in which to look for its bases, so open such a document from its
file.

### 1.2 `includes these scenarios:` — scenarios in a different file

```
the knowledge base transfer includes these resources:
    transfer_rules.

the knowledge base transfer includes these scenarios:
    transfer_cases.
```

A document can take scenarios from other files with an
`includes these scenarios:` line that names the files, in the same way as
`includes these resources:` (LE2 `language.md` §14.3). The system reads each
file whole and keeps its scenarios and queries, as well as everything that
`includes these resources:` keeps: the templates, the laws and the timeless
rules.

- **The `initially` sentences of the file are kept**, because they describe a
  case and so belong with the scenarios. This is the opposite of `extends`
  (§1.1), for the same reason. They apply to every run of the program, not only
  to the scenarios of that file.
- **A scenario file can include the rules that it tests**, so it can also be
  opened and run on its own. When the document includes the same rules, the
  system reads them once.
- **An included scenario is run by name**, as a scenario of the document is
  (§3.9): `./lps run examples/le/transfer.le --scenario overdrawn`. In the
  editor, the list next to **Run** shows the included scenarios after the
  document's own. A run that selects no scenario uses the document's first
  scenario.
- **Two scenarios with the same name are an error**, `included_case_clash`,
  reported on the `includes these scenarios:` line with both locations.

In the example, `examples/le/transfer.le` takes its rules from
`transfer_rules.le` and two of its three scenarios from `transfer_cases.le`;
`tools/include_scenarios_test.pl` is the test.

### 1.3 Three ways to use the text of a different file

A document can use the text of another file in three ways, compared below (LE2's
`language.md` §14.4 has the same table).

| | `includes these resources:` | `extends` (§1.1) | Companion `.lps` file |
|---|---|---|---|
| Where you can use it | Plain LE and LE for LPS. | LE for LPS. Plain LE reads the line, but only the LPS checks use it. | LPS2 only. |
| How a document asks for it | A section before the knowledge base. | `the knowledge base X extends B.` | The document does not ask. LPS2 uses `foo.lps` with `foo.le` because the two files have the same name. |
| Where the software is | LE2 `le_kbs.pl`, `fetch_resources/3`. | LE2 `le_kbs.pl`, `fetch_base/4`. The checks are in `le_lps.pl`. | LPS2 `src/edges/lps_le.pl`. |
| What the document gets | The templates, the rules, the ontology, and the resources of the file. For LPS, also the `initially` sentences and the settings. | Only the agreement: the templates, the laws, the constraints and the timeless rules. | LPS and Prolog clauses: `display/2`, `findall`, the settings of the engine. |
| What the document does not get | The scenarios and the queries. | The scenarios, the queries, the `initially` sentences and the settings. | — |
| Special abilities | A `.pl` resource gives Prolog clauses to `prolog` goals. Only the LE2 reasoner uses them. The LPS translation does not use them. | `this law replaces law L of B.`, and the warnings `lps_replaces` and `lps_extends_clash`. | — |

`includes these scenarios:` (§1.2) is a fourth way: it gets everything that
`includes these resources:` gets, plus the scenarios, the queries and the
`initially` sentences.

---

## 2. Declarations

| LE | internal |
|---|---|
| `the maximum time is *N*.` | `maxTime(N).` |
| `the maximum real time is *N*.` | `maxRealTime(N).` |
| `the minimum cycle time is *N*.` | `minCycleTime(N).` |
| `the events are: …` | `events([…]).` |
| `the actions are: …` | `actions([…]).` |
| `the fluents are: …` | `fluents([…]).` |
| `…; <value> by default` on a fluent | `defaults([…]).` (LPS2 only) |
| `the constants are: …` | One timeless fact for each constant, and its template. |
| `the functions are: …` | Templates whose value you can write without their last argument (§2.4 of the LE2 reference). |
| `the prolog events are: …` | `prolog_events([…]).` |
| `the templates are: …`, `the predicates are: …` | Nothing. These are timeless words. |

`the actions are:` and `the prolog events are:` are new sections, and an author
must not leave them out, because LPS distinguishes an *action* from an *event*:

- an action is something that the program does, and the engine checks its
  preconditions before it can happen;
- an event is something that comes to the program from outside.

The engine relies on this distinction everywhere, and the use of a name does
not show which of the two it is. All three of the older programs declare both
kinds.

### `; known as f`

An addition after the `;` at the end of a template, in the same family as
`; opposite`, `; synonym` and `; prepositional`:

```
    *a player* has played *a choice*; known as played.
```

This line connects the template to `played/2`, the relation called `played`
with two arguments, which LPS uses instead of the `has_played/2` that LE2 would
otherwise build from the template's words. The addition is optional, and has two
practical uses:

1. The generated internal form of the program uses that name as its label, and
   so do the rows of the timeline and the state-transition diagram.
2. A companion `.lps` file (§7) must use the same name for the same relation.

The arguments of the relation are in the same order as the `*slots*` of the
sentence.

### `; 0 by default`

```
    the balance of *an account* is *an amount*; known as balance; 0 by default.
    the owner of the token is *an account*; known as owner; the zero address by default.
```

A default gives the value of the fluent's **last** argument for a key that has
no stored fact; the key is all the other arguments together. It is the same idea
as the zero of a Solidity mapping, or the `default` of the action language C+.
The two lines above give `defaults([balance(_, 0), owner('the zero address')])`,
an LPS2 declaration (`docs/dev/le-lps-interface.md` §5, version 3). The system
never writes a default into the state, which holds exactly what the program put
in it; it supplies the default only when something reads the state.

- **Reading.** `the balance of bob is an amount` asks about a known key, bob, so
  the condition is true for bob's stored fact or, if there is none, with the
  amount 0. When the key is not yet known, the system goes through the stored
  facts only, so a sum or a count over a fluent with a default uses only the
  stored entries; the checker warns about such a count (`lps_default_count`).
- **A statement that a value is missing.**
  `it is not the case that the balance of bob is a thing` is never true, because
  bob always has a balance, 0 at least. The checker reports this
  (`lps_default_absence`).
- **Writing.** `the balance of the recipient that is N becomes N + amount`, for a
  recipient with no stored entry, reads the default as N and stores the new
  value. An action that starts a value without ending the old one would leave one
  key holding two values at once (`lps_default_two_values`).
- **The timeline** shows the rows of the stored entries, plus one line for each
  fluent with a default: *every other: balance(…, 0)*. An explanation of a
  default value says that it is one:
  `balance(dan,0) holds at cycle 3 — (the default: no entry was stored)`.
- **Deploy as Solidity** writes as a plain mapping the fluents whose default is
  the zero of their kind of value (0, the zero address, false, the empty text),
  with nothing beside the mapping to record which keys are present. It refuses
  any other default.
- The legal view, a timeless program about the stated facts, and LPS both
  receive the defaults as ordinary facts (`le_lps:lps_expand_defaults/2`).

A default must be a fixed value, and only a fluent of an LPS program can have
one. On any other template, the system reports a default as `default_not_lps`
and ignores it.

### `the constants are:`

```
the constants are:
    the unlimited allowance is 115792089237316195423570985008687907853269984665640564039457584007913129639935.
```

A constant names a value, one line for each constant (LE2 language reference
§2.3). Each line declares the template
`the value of the unlimited allowance is *a number*` and states its one fact. The
name can then be used in a sentence, such as
`the second amount is different from the unlimited allowance`, and Logical
English looks the value up (`the_value_of_the_unlimited_allowance_is(H), G \= H`);
an explanation shows this step as one of its reasons. The fact has no time, so a
law can read it at any time. The checker reports a constant that nothing uses
(`unused_constant`).

### `the functions are:`

```
the functions are:
    the price of *a cup* is *an amount*.
```

A function is a template that ends in `... is *a value*`. Wherever a value is
needed, the sentence can then be written WITHOUT that last argument (LE2
language reference §2.4), so a law can compare the value without naming it
first:

```
if a customer orders a cup
    and the price of the cup > 10
then the barista asks about the cup.
```

The condition that asks the function for its value is placed before the
condition that uses it, so the reactive rule above becomes
`reactive_rule([happens(ordered(A,B),C,D), the_price_of_is(B,E), E>10], ...)`.
An ordinary rule or fact gives the function's value; in this example it has no
time. A fluent can be a function too: declare its template in `the fluents are:`
(where it gets its role and its additions) and again, bare, in `the functions
are:`. Then `the balance of the sender < the amount` reads the fluent at the
time of the condition, as `the balance of the sender is an amount A and A < the
amount` does, and a time of its own can follow (`the hunger of the person > 2
at the time`). A template declared only in `the functions are:` is not a
fluent. `examples/le/functions.le` is the full example. `; defines global` once did a similar job, but it is no
longer part of the language.

---

## 3. Sentences

### 3.1 Temporal suffixes

Each use of a template in a rule can have one of these endings:

```
    … at <time>
    … from <time> to <time>
    … from <time>
    … to <time>
```

Here `<time>` is usually the name of a time, typically with an ordinal word
(`a first time`, `the second time`), and sometimes a whole number.

- `at T` on a fluent → `holds(F, T)`
- `from T1 to T2` on an event or action → `happens(E, T1, T2)`
- `from T` on an event or action → `happens(E, T, _)`: the event starts at T and
  its end is unnamed. The engine makes an event or action that cannot be
  divided end at T + 1; the end of a composite event (an event made of other
  events) stays open.
- `at T` on an event or action → the same as `from T` (the reading of the Event
  Calculus)
- `to T` on an event → `happens(E, _, T)`, the **prospective form** (§5)

(The system reads `from T` on a fluent as `at T`, with a warning. It never reads
`… is different from 5` in a template as a time.)

**What the system accepts as a `<time>`.** The words after the last `at`, `from`
or `to` of a sentence are read as a time only when they are one of these four
things:

1. A whole number, for example `3`.
2. A name with the noun `time`, for example `a time`, `the other time`,
   `a second time` or `a time T1`. A short capitalised name at the end, such as
   `T1`, is an identifier: a short name for the time.
3. An identifier alone, for example `T1`, when the rule already contains it
   before this sentence, usually from a name such as `a time T1` in the
   conclusion.

So these two rules are equivalent, and the system makes the same LPS rule from
each:

```
    I alert the driver to an emergency from a time to an other time
    if I press the alarm signal button from the time to the other time.

    I alert the driver to an emergency from a time T1 to a time T2
    if I press the alarm signal button from T1 to T2.
```

4. A new identifier alone, for example `T1` or `T`, that the rule did not
   contain before this sentence, but only when:
   - the sentence without the ending is a sentence of a declared fluent, event
     or action, and
   - no template takes the identifier as one of its values.

So the first rule above can be written without the noun `time`:

```
    I alert the driver to an emergency from T1 to T2
    if I press the alarm signal button from T1 to T2.
```

An identifier that a template uses is not a time. With the template
`the train goes from *a place* to *an other place*`, in `the train goes from
B to C` the words `from B to C` stay in the sentence, and `B` and `C` are the two
places, whether or not the rule already names `a place B` and `a place C`. Words
after `from` or `to` that are not a time stay in the sentence; if the sentence
then matches no template, the editor shows the error `missing_template` or the
warning `undeclared_name`.

An identifier at the end of a sentence of a declared fluent, event or action is
the time, not part of the last value. With the template `the train is in *a
location*`, `the train is in a station at T2` says where the train is at time
`T2`; the station is not `T2`.

(Before 19 November 2026, the third form was not a time. Before 6 December 2026,
the fourth form was not a time, and the system read `a station at T2` as the
station `T2`.)

A sentence without such an ending gets its time from its position:

- In a `when … then …` law, the sentence gets the times of the event that
  triggers the law.
- In `it must not be true that …`, each condition gets the moment when the event
  starts.
- In an `if … then …` reactive rule, all the conditions have one time, and each
  conclusion starts at that same time; but when one of the conditions is an
  event, the conclusions start when that event ends (§3.5).
- In `initially`, there is no time.

So some sentences need no written times: a law or a constraint whose conditions
all read the state at the start of its one event, and a reactive rule whose
conditions read one state and whose actions start from that state:

```
    if there is a fire in a room
        and it is not the case that an alarm is on
    then an alarm goes on.
```

This rule is exactly
`reactive_rule([holds(fire(R),T1), holds(not(alarm),T1)], [happens(alarm_goes_on,T1,T2)])`.
The engine tries the action from the state that the conditions read, which is
what `… from the time` would also say. The part of the system that turns rules
back into English (`le_lps_write.pl`) writes all three kinds of sentence this
way, for example a constraint:

```
    it must not be true that
        a sender transfers an amount to a recipient
        and the balance of the sender is a second amount
        and the second amount < the amount.
```

This constraint is exactly
`d_pre([happens(transfer(S,A,R),T1,T2), holds(balance(S,B),T1), B<A])`.
You write times only where a sentence must relate two moments.

A time is an *ending added to a sentence*, not one of a template's arguments, as
in the three older programs. So one fluent template serves both
`the reward is 0` in an `initially` sentence and
`the reward is a number at the first time` in a condition.

**How to say that some conditions are not all true together.**
`it is not the case that` can govern several conditions, each on its own line,
indented below it. When one of them is a fluent or an event, together they form
one negated conjunction (a statement that the conditions are not all true
together), which the system reads at one time:

```
    a person is the first at a time if
        the person is present at the time
        and the person is ranked a number N
        and it is not the case that
            an other person is ranked a number M
            and M < N
            and the other person is present at the time.
```

→ `l_int(holds(first(A),B), [holds(present(A),B), is_ranked(A,C), holds(not([is_ranked(D,E), E<C, holds(present(D),B)]),B)])`.
The list in `not` is the LPS form of a negated conjunction. (Before 18 October
2026, the system wrote it as a Prolog `not(…)`, and the run stopped with an
error about `holds/2`.)

### 3.2 `initially`

```
    initially the reward is 0.
    initially the goat is at the north bank and the wolf is at the north bank.
```

→ `initial_state([reward(0)]).`, `initial_state([loc(goat,north), loc(wolf,north)]).`

One `initially` sentence can hold several fluents, separated by `and` or a comma,
on one line or several. The system splits a line at each `and` and comma only
when every part is a sentence of a fluent in `the fluents are:`, so a fluent
with `and` in a value, such as `the owners are alice and bob`, stays one fluent.

An `initially` sentence in the knowledge base applies to every run; one in a
scenario (§3.9) applies only to the run of that scenario.

### 3.3 Timeless facts and rules

An ordinary Logical English fact or rule, using the templates in
`the templates are:`:

```
    scissors beats paper.
    *a place* is across from *another place* if …
```

→ a Prolog clause. When the rule has conditions and none of them has a time, the
result is `l_timeless(Head, Conditions)`.

### 3.4 `when … then …` — causal laws

**`when` says what an event does.** The `when` part names exactly one event or
action, the trigger, and can add more conditions. The `then` part says how the
state changes.

```
    when a player inputs a choice and an amount
        and the amount > 0
    then the player has played the choice.
```
→ `initiated(happens(inputs(P,C,A), T1, T2), played(P,C), [A > 0]).`

```
    when a player inputs a choice and an amount
    then it is not the case that the player has played the choice.
```
→ `terminated(happens(inputs(P,C,A), T1, T2), played(P,C), []).`

```
    when a player inputs a choice and an amount
    then the reward that is a number becomes number + amount.
```
→ `updated(happens(inputs(P,C,A), T1, T2), reward(N), N-N2, [N2 is N + A]).`

The `then` part therefore has one of three shapes:

- a fluent, which starts to be true;
- a fluent after "it is not the case that", which stops being true;
- `the <fluent> that is <var> becomes <expression>`, which changes a value.

Several shapes can be joined with `and`, and the sentence then gives several
laws. A fluent that stops can come first or last:

```
    when a person presses a button
    then it is not the case that the button is lit
        and the button is dark.
```

When `le_lps_write.pl` writes laws back as English (in `effects/3`), it gathers
the effects of one event that share the same conditions into one sentence, with
the fluents that start to be true first.

**A label and its source.** A law, a reactive rule or a constraint can have the
label of a rule of LE2 (LE2 language reference §15.5), with the document it
comes from:

```
rule transfer_2 with provenance ERC20 at function transfer,
        confer "emit Transfer":
when a sender transfers an amount to a recipient
then the balance of the recipient that is an amount becomes amount + the amount.
```

`rule transfer_2, as stated in ERC20 at function transfer:` is the same. The
label names the law, as `rule credit:` does, and the explanation and
View ▸ The original this was converted from use the citation to show the source.

### 3.5 `if … then …` — reactive rules

**`if` says what to do about it.**

```
    if a first player has played a first choice at a first time
        and a second player has played a second choice at the first time
        and the first player is different from the second player
        and the first choice beats the second choice
        and it is not the case that the game is over at the first time
    then initiate the game is over from the first time to a second time
        and the reward is a prize at the first time
        and the first player gets the prize from the first time to a third time.
```
→ `reactive_rule([holds(played(P1,C1),T1), holds(played(P2,C2),T1), P1 \== P2, beats(C1,C2), holds(not gameOver, T1)], [happens(initiate gameOver, T1, T2), holds(reward(Pz), T1), happens(pay(P1,Pz), T1, T3)]).`

In a `then` part, `initiate <fluent>` and `terminate <fluent>` are immediate
effects, written as `happens(initiate F, …)` and `happens(terminate F, …)`.

A conclusion after `then` can be an action to do or a condition to check. The
template's declaration decides which, not the conclusion's position: a template
declared as an action or an event becomes `happens/3`, and one declared as a
fluent becomes `holds/2`.

**When the conclusions occur.** The engine runs a Logical English program
exactly as it runs the same program in the older form, cycle by cycle;
[`lps.md` §13a](lps.md#13a-how-a-program-runs-step-by-step) gives the order of
the steps, which goal comes first, and when a run fails. One difference in how
the two forms are *written* matters a great deal: a conclusion without its own
time gets the time of the conditions (§3.1).

```
    if the guest is waiting
    then the guest enters.
```

This rule is `reactive_rule([holds(waiting,T1)], [happens(enters,T1,T2)])`: the
guest must enter in the cycle in which the rule fired. If a constraint forbids
the entry in that cycle, such as
`it must not be true that the guest enters and the door is locked` while the
door is locked, the goal is impossible and the run ends in `failure`. To let the
action be postponed until the constraint permits it, give the conclusion its own
times:

```
    if the guest is waiting at a first time
    then the guest enters from a second time to a third time.
```

The guest then enters in the first cycle in which the door is not locked.

When a condition is an event, the conclusions move to the moment when the event
ends:

```
    if the door opens
    then the guest enters.
```

The guest enters in the step after the door opens: the rule is
`reactive_rule([happens(opens,T1,T2)], [happens(enters,T2,T3)])`. The conditions
about the state are still read at the start of the event, in the state in which
it happened. (Before 29 September 2026, the conclusion started when the door
*started* to open, a moment already past when the engine received the event, so
the run failed.) The same rule with its times written means the same:

```
    if the door opens from a first time to a second time
    then the guest enters from the second time to a third time.
```

### 3.6 Intensional fluents and composite events

A Logical English rule whose conclusion has one of the time endings of §3.1:

```
    the players are a number N at a time if
        N is the sum of each V such that
            a player has played V at the time.
```
→ `l_int(holds(num_players(N), T), [holds(findall(V, [holds(played(P,V),T)], L), T), sum_list(L, N)]).`

An aggregate, a condition that collects many answers into one value, is part of
Logical English (LE2 `language.md` §5).
`L is the list of each V such that …` keeps the values as a list:
`holds(findall(V, …, L0), T), L0 = L`. Both the result and the thing collected
must be named, `N` and `V` above, and the condition after `such that` goes on
its own indented line.

If the condition is written on the same line as the other words, the system
reads the sentence as an ordinary "is" and the run fails; the same happens if
the collected thing is written as "each a value". The aggregate collects only
over the lines indented below it. A condition at the level of the sentence's
other conditions (`    and N > 5`) comes after the aggregate, not inside it,
even when the aggregate is the first condition, on the `if` or `when` line.

An aggregate is calculated at the time at which its own condition reads the
state: the sentence's time when that condition has none, or the condition's own
time when it gives one, as `… at the first time` does. So
`if a player has played a value at a first time and N is the sum of each V such that a second player has played V at the first time …`
gives `holds(findall(V, [holds(played(P2,V),T1)], L), T1)`.

```
    a player pays a prize from a first time to a second time if
        an account is credited with the prize at the first time
        and the account is settled from the first time to the second time.
```
→ `l_events(happens(pay(P,Pz), T1, T2), [ … ]).`

An `at` ending gives `l_int`, and a `from … to …` ending gives `l_events`. The
system *checks* the ending against the declarations:

- A conclusion with a template that is declared as a fluent must use `at`.
- A conclusion with a template that is declared as an event or an action must use
  `from … to …`.

An intensional fluent is one that a rule calculates from other fluents. The
system never stores it in the state, so the timeline does not show it; ask about
it instead:

- `why(holds(F), T)` gives the rule that yields the fluent at cycle T, with each
  condition and the values that made it true.
- `why_not(holds(F), T)` gives each rule that could yield the fluent, with the
  conditions that are true and the first condition that is false.

See the guide to the editor, `docs/user/guide/ide.md`, "Asking why". Before 16
October 2026, *why not* answered that nothing in the program could make such a
fluent true.

### 3.7 `it must not be true that …` — integrity constraints

```
    it must not be true that
        a player inputs a choice and an amount from a first time to a second time
        and the amount <= 0.
```
→ `d_pre([happens(inputs(P,C,A), T1, T2), A =< 0]).`

The sentence can also start with `it is not the case that`, as a constraint of
simple Logical English can. The meaning is the same:

```
    it is not the case that
        I eat something
        and I go to sleep.
```

In a scenario, `it is not the case that` states that one sentence is not true
([Logical English reference, §3](https://le2.logicalcontracts.com/docs/user/reference/language#3-rules-and-facts)).

A constraint that mentions no event applies to every state: it is an
**invariant**. For example, the total supply of a token is the sum of all its
balances:

```
    it must not be true that
        the total supply is an amount T at a time
        and S is the sum of each B such that
            the balance of an account is B at the time
        and S is different from T.
```

When a call would break a constraint, whether an invariant or a condition that
must be true before an action can happen, the system refuses the whole call and
records the refusal. The editor's timeline shows the refused call struck
through, and `why_not(happened(A), T)` answers `refused_by_constraint`, with the
constraint that refused the call and the values that made it true.

### 3.8 `the goal is that …` — planning

```
    the goal is that the goat is at the south bank and the wolf is at the south bank.
```
→ `achieve(loc(goat,south) & loc(wolf,south)).`

A document with a goal also needs the line `:- lps_engine(planning).`, which
`le_lps.pl` writes for you. A goal is how a document says that the program is a
planning problem.

The settings of the planning engine are facts, written in the knowledge base
like any other fact. Each is a sentence of a template that Logical English
already has, so the document declares nothing:

```
    the maximum number of planned actions in a cycle is 1.
    the planning horizon is 14.
    the planning search is auto.
```
→ `:- lps_engine(planning, [max_concurrency(1), horizon(14), search(auto)]).`

| Sentence | Option of the planning engine | Value |
|---|---|---|
| `the maximum number of planned actions in a cycle is N.` | `max_concurrency(N)` | a whole number, 1 or more |
| `the planning horizon is N.` | `horizon(N)`, the longest plan in cycles | a whole number, 1 or more |
| `the planning search is S.` | `search(S)` | `auto`, `bfs`, `greedy` or `astar` |
| `the maximum number of planning nodes is N.` | `nodes(N)` | a whole number, 1 or more |
| `the policy after a failed plan is P.` | `on_plan_failure(P)` | `replan` or `reactive` |

[The planning section of the LPS reference](lps.md#14-planning) says what each option does and what the engine
uses when a document does not state it, with one difference: a document that
does not state the search gets `bfs`, not `auto`. Another value than those in
the table is an error. A setting in a document that has no goal is a warning,
because nothing is planned. `examples/agents/minecraft/crafting.le` uses the
three sentences above.

### 3.9 Observations

A scenario is a list of events, each with its time:

```
scenario one is:
    miguel inputs rock and 1000 from 1 to 2.
    bob inputs paper and 1000 from 1 to 2.
```
→ `observe([inputs(miguel,rock,1000)], 2).` and one more.

`observe/2` receives the *end* time, so `from 1 to 2` gives `2`.
`miguel inputs rock and 1000 from 1` and `… at 1` mean the same, because an
observed event or action cannot be divided, and so ends one moment after it
starts. A scenario sentence without a time is an error, not a fact at time 0: an
observation without a time has no meaning in LPS, and placing it silently at the
start of the run would be worse than an error.

An event must end at time 2 or later. A run starts from the state at time 1, so
it can never observe an event written `from 0 to 1` or `at 0`. Such a sentence is
an error, `lps_observed_too_early`; to say what is true when the run starts, use
`initially` (§3.2). (Before 29 December 2026, the run left the event out and said
nothing. A program in the older syntax still runs without it, as in LPS1, with
the warning `observed_too_early`.)

A run observes **one** scenario. A document can have several, to try the same
rules on different histories; it then runs the first, and a warning names the
others. To select another scenario, give its name:

```
./lps run contract.le --scenario late
```

In the editor, select the scenario in the list next to **Run**, which appears
when a document has more than one scenario. A name that the document does not
have is an error, which lists the names it does have. (Before 29 September 2026,
the system observed the events of all the scenarios together, in one run, as one
history.)

A scenario can also say how its run starts, with `initially` sentences (§3.2):

```
scenario one is:
    initially bob is hungry and bob is sleepy.
```

These fluents are in the initial state only when the run observes this scenario.
(Before 27 November 2026, the system silently ignored an `initially` sentence in
a scenario, and the run started with no fluents.)

Scenarios can also come from another file, with `includes these scenarios:`
(§1.2), and are selected in the same way.

### 3.10 Budgets, and the size of a whole number

Four built-in templates let a program state what the **contract it becomes when
deployed** may cost to run, and where its arithmetic stops. All four are used as
ordinary conditions of an ordinary `it must not be true that` sentence.

```
    it must not be true that
        the gas of transfer is an amount
        and the amount > 60000.

    it must not be true that
        the code size of the contract is an amount
        and the amount > 20000.

    it must not be true that
        the call data of transfer is an amount bytes
        and the amount > 200.
```

Here `transfer` is the name of the action, given by `; known as transfer`.

**The four budgets are checked when the program is deployed, not while it
runs.** *Misc ▸ Deploy as Solidity* writes and compiles the contract, then runs
the program's scenario again on an EVM (Ethereum Virtual Machine, the machine
that runs contracts) and compares each budget with the measured value. When a
budget is exceeded, it **stops the export** and gives the call and the value.

A run has no contract to measure and no gas to use, so when you run a program
that states a budget, the system says that it does not model the value rather
than ignoring the sentence silently. Two limits are always checked, even when
the program does not state them, because they are not optional:

- **EIP-170**: 24,576 bytes of deployed code; a larger contract cannot be
  deployed.
- **EIP-7825**: 2^24 gas for one transaction; a larger call can never be
  included.

The gas limit of a *block* is neither of these: the validators vote on it, so
the system reports it as a typical value and never enforces it.

The fourth template is about arithmetic:

```
    it must not be true that
        a depositor deposits an amount
        and the balance of the depositor is a second amount
        and the largest whole number is a third amount
        and second amount + amount > the third amount.
```

A whole number in Logical English has no upper limit; in a contract, the same
number is a `uint256`, which has one. Since Solidity 0.8, an addition that
exceeds that limit does not wrap round to zero: the whole call is reverted.
Without the sentence above, the program and the chain disagree about the result
of the call, and nothing shows the difference.

With the sentence, the two agree: the program refuses the deposit, and the
contract reverts the call. The exporter knows that this limit is the one that
`pragma ^0.8` already enforces at that `+`, so it does **not** write it again as
a separate check.

Where a program does arithmetic without such a stated limit, *Deploy as
Solidity* lists each place in its notes, with the sentence that would close the
gap, but never writes that sentence into the document.

### 3.11 `display`

```
    the balance of a person that is an amount is drawn as
        a rectangle from [*x*, 0] to [*right*, *amount*] labelled the person if …
```

This sentence is **not** part of the language. A `display/2` clause is a Prolog
term holding a list of properties, and nothing is gained by writing such a list
in English. Drawing clauses belong in a companion `.lps` file (§7), which is why
`examples/le/badlight.le` has a `badlight.lps` next to it; that pair of files is
the documented answer.

### 3.12 Programs that react to real time

Some programs must react to the real world as it changes: an alarm, a machine
controller, a contract with deadlines. Such a program runs in a **live
session**, a run with no maximum time that goes on cycle after cycle until
someone stops it, while events arrive from outside.
[Introducing LPS2 §9](../overview/introducing-lps2.md#9-sessions-that-do-not-stop)
and [Using the editor](../guide/ide.md#sessions-that-do-not-stop) say how to
start a live session.

**The engine does not read the computer's clock.** Its time is the cycle number;
a live session only waits between cycles, so that each cycle takes a fixed
length of real time. A program therefore never asks "what time is it?". To make
a program react to real time, follow these three steps:

1. Set the length of a cycle.
2. Write each delay as a number of cycles.
3. Let the world send the time of day to the program, as an event.

**Step 1: set the length of a cycle.** Write this declaration:

```
    the minimum cycle time is 1.
```

The number is in seconds and can be a decimal, such as `0.5`. In a live session,
each cycle then takes at least one second, so "30 cycles" means "30 seconds".
The **every N ms** box of the Live panel and the `--cycle-ms` option of
`./lps live` also set the length of a cycle, in milliseconds; when the program
and the box disagree, the session uses the longer length. With neither, a cycle
takes 500 milliseconds (half a second). The declaration has no effect on an
ordinary run (**Run**, or `./lps run`), which does its cycles as fast as it can.

**Step 2: write each delay as a number of cycles.** This program sounds an alarm
when a door stays open for 30 seconds:

```
the target language is: lps.

the minimum cycle time is 1.

the events are:
    the door opens; known as opens.
    the door closes; known as closes.

the actions are:
    the alarm sounds; known as sound.

the fluents are:
    the door is open; known as open.

the knowledge base door alarm includes:

when the door opens then the door is open.
when the door closes then it is not the case that the door is open.

if the door opens from a first time to a second time
    and a third time = the second time + 30
    and the door is open at the third time
then the alarm sounds from the third time to a fourth time.
```

The reactive rule names three times: the door opens from the first time to the
second, and the third time is 30 cycles after the second. The engine keeps the
rule until the third time and then checks the door: if it is still open, the
alarm sounds; if somebody closed it before then, nothing happens.

The same program can be tested with scenarios (§3.9) by adding a maximum time,
such as `the maximum time is 50.`, and two scenarios:

```
scenario short is:
    the door opens from 1 to 2.
    the door closes from 10 to 11.

scenario long is:
    the door opens from 1 to 2.
```

In the scenario `short` the alarm does not sound; in the scenario `long` it
sounds at cycle 32. Remove the maximum time again before starting a live
session.

**Step 3: let the world send the time of day.** A rule that depends on the time
on a clock rather than on a delay, such as "the shop closes at 17:00", should
not count cycles from the start of the session. Declare the time of day as an
event instead:

```
the events are:
    the clock shows *an hour*; known as clock_shows.

the actions are:
    the shop closes; known as shop_closes.

the fluents are:
    the shop is open; known as shop_open.

the knowledge base shop hours includes:

initially the shop is open.

when the shop closes then it is not the case that the shop is open.

if the clock shows an hour from a first time to a second time
    and the hour >= 17
    and the shop is open at the second time
then the shop closes from the second time to a third time.
```

Something outside the program must send the event `clock_shows(17)` at 17:00:
a person in the Live panel, another program through the web interface's
`observe` operation, or a language model over MCP (Model Context Protocol)
([LPS over MCP](../api/mcp.md)). The session's channels
([`lps.md` §13](lps.md#13-observations)) can ensure that only the clock can
send `clock_shows`.

The advantage of this arrangement is that **every run can be repeated**: a
scenario gives the same events at the same cycles each time, so the program
gives the same answer each time and can be tested before it runs in real time:

```
scenario evening is:
    the clock shows 16 from 2 to 3.
    the clock shows 17 from 5 to 6.
```

In this scenario, the shop closes at cycle 7.

**The accuracy of the time.**

- **An event is delivered at the next cycle.** An event that arrives in the
  middle of a cycle reaches the program at the start of the next one, so the
  program reacts one cycle later at the earliest. Make a cycle shorter than the
  shortest delay that matters to you.
- **A cycle can take longer than asked.** When the computer is busy, a cycle can
  exceed its minimum length and the cycle count falls behind the clock; the
  heading of the Live panel then shows the real rate. For a time that must agree
  with the clock, such as midnight, send the time as an event (step 3) instead
  of counting cycles.
- **The fluent `real_time` is not the time on the clock.** The engine calculates
  `real_time` from the cycle number ([`lps.md` §15](lps.md#15-settings)). The
  settings that start with `simulatedRealTime` change this calculation for test
  runs; they do not make a live session read the clock. When a program declares
  `simulatedRealTimePerCycle`, a live session ignores `the minimum cycle time`,
  because some older programs use the minimum cycle time as the length of a
  *simulated* cycle (`examples/le/loan_agreement.lps` uses six hours).
- **Do not read the computer's clock in Prolog.** A rule in the companion `.lps`
  file (§7) can call the Prolog predicate `get_time/1` to get the computer's
  time, but this is not recommended: the run then depends on when it starts, and
  a scenario can give a different answer each time. Send the time as an event.
- **In a reactive rule, check the state at the end of an observed event**, as
  `the shop is open at the second time` does in the example above. At the time of
  writing (18 November 2026), a condition on the state at the *start* of an
  observed event (`… at the first time`) does not make the rule fire.

---

## 4. Conditions

The constructs that LE2 already reads work unchanged in the conditions of a
rule: `and`, `or`, `it is not the case that`, aggregates
(`is the sum of each … such that …`), comparisons, arithmetic and lists. The
exception is `for all cases in which … it is the case that …`, which has no LPS
reading and is refused (§8). The conditions of a law are like those of any other
sentence:

```
    when a sender airdrops an amount to a list
        and a recipient is in the list
        and N is the count of each E such that
            E is in the list
            and E is equal to the recipient
    then the balance of the recipient that is a second amount becomes second amount + amount * N.
```

(A list is a value like any other, in an observation as in a rule:
`alice airdrops 5 to [bob, carol, bob] at 3`. Because the balance has a default,
bob, who is in the list twice, makes one instance of the law and receives 10: an
update law of a fluent with a default runs once for each *distinct* answer.)

**`or` between conditions.** An `or` can join conditions of a law, a reactive
rule, a constraint, a composite event, an intensional fluent or a timeless rule:

```
    when a person is born in the uk to a parent
        and the act is in force
        and the parent is a british citizen
            or the parent is settled in the uk
    then the person is a british citizen.
```

LPS has no `or` of its own between fluents or events, so the system writes one
law (rule, constraint or definition) for each alternative: here one for a parent
who is a citizen and one for a parent who is settled. Four points follow:

- **Indentation says what the `or` joins**, as in the rest of Logical English:
  above, only the two sentences about the parent. In a `when` law each
  alternative needs its one event, so `when the bell rings or bob speaks` is
  correct, and `when bob speaks and bob is cold or bob is hot`, on lines of the
  same level, is an error.
- **`it is not the case that` over an `or`** denies each alternative.
- **An update is made once.** When both alternatives of `… then the count that is
  a number becomes number + 1` are true of one event, the count goes up by 1. Two
  different events that both happen are two updates.
- **In other places, an `or` of fluents or events is an error** (`not_lps`, §8):
  after `then`, in `initially`, in `the goal is that …`, and inside an aggregate.
  For two ways to do something, write a composite event with two rules (§3.6).

An `or` of comparisons only, such as `the amount < 0 or the amount > 10`, stays
one condition. (Before 29 December 2026, an `or` of fluents stopped the run with
an error about `holds/2`, a constraint with one never applied, and an `or` after
an event with written times was read as `and`.)

§3.1 adds the time ending. `le_lps.pl` also decides, for each condition
separately, whether it becomes `holds/2`, `happens/3` or an ordinary Prolog
goal:

| the condition's template was declared as | becomes |
|---|---|
| a fluent | `holds(F, T)`, or `holds(not F, T)` after a negation |
| an event, action or prolog event | `happens(E, T1, T2)` |
| a timeless template, or one of the built-in conditions of Logical English | the goal, without a time |

A fluent or an event without its own time gets the time of the rule, which is
the time of the other conditions; a sentence in a `when` law gets the times of
the event that triggers the law.

---

### 4.1 The constructs from the wordings of policies and laws

LE2's language reference §18 has five short forms of ordinary Logical English,
taken from the way insurance policies and laws are written, and §7 has the
arithmetic functions `min` and `max`. Four of them work in LE for LPS:

| Construct (LE2 language.md) | In LE for LPS |
|---|---|
| Lists of values, `the cause is any of the following:` (§18.1) | As in LE: a list membership, which LPS reads (`member/2`). A list with a name is a constant. |
| Conditions of a section, `section during the term applies where:` (§18.2) | In each law and reactive rule of the section, after the rule's own conditions, so that a law's trigger stays its only event. A condition of the section that is an event or an action is an error (`section_conditions_event`). |
| Write-backs, `rule default does not apply if …` (§18.3) | For a labelled law, reactive rule or constraint (§3.4): its conditions are added, denied, after the law's own. `rule default does not apply.` removes the law, as an amendment that deletes a clause. |
| Amount phrases, `up to`, `less`, `whichever is the less` (§18.4) | In conditions, and in the value of an update: `then the reserve that is a reserve becomes reserve less amount`. They are written as `min` and `max`, which LPS evaluates. |
| Causal chains, `; chain of:` (§18.5) | For timeless templates only. A chain of fluents or events is refused (`chain_in_time`): the causal laws of §3.4 say in which order events cause each other. |

`the minimum of A and B is C` (a condition of LE) has no LPS reading and is
refused (§8); write `C = min(A, B)`. A loan agreement with a section during its
term and a payment holiday that is a write-back:

```
section during the term applies where:
    the term has started.

rule default:
    when a borrower misses a payment
    then the borrower is in default.

rule holiday:
rule default does not apply if the borrower has a payment holiday.
```

The law `default` is translated as
`initiated(happens(misses_a_payment(A),B,C), is_in_default(A), [holds(the_term_has_started,B), holds(not(has_a_payment_holiday(A)),B)])`.

## 5. The prospective form

`docs/project/plans/le_lps_design.md` §6 named the prospective form as the one
real open problem, and made it the test that this language had to pass. The
example comes from `prospectiveGoat.pl`:

```prolog
false loc(goat,L) at T, loc(wolf,L) at T, not loc(farmer,L) at T, row(_,_) to T.
```

`row(_,_) to T` connects `T` to the state that a crossing *would produce*, so
the constraint is about a state that does not exist yet, described by the
action that the engine is considering.

**The form can be said in English, with the third ending of §3.1:**

```
    it must not be true that
        a crossing happens to a time
        and the goat is at a place at the time
        and the wolf is at the place at the time
        and it is not the case that the farmer is at the place at the time.
```

→ `d_pre([happens(row(_,_), _, T), holds(loc(goat,L), T), holds(loc(wolf,L), T), holds(not loc(farmer,L), T)]).`

`… to a time` without `from` is exactly `row(_,_) to T`: an event whose end is
the moment of the constraint and whose start is unnamed. Read aloud, "it must not
be true that a crossing happens *to* a time and, *at* that time, the goat and the
wolf are together without the farmer", the sentence says what the constraint
means.

The language therefore passes the test, and the limit on scope set in
`docs/project/plan-of-record.md` §I.9.6 is smaller than
`docs/project/plans/le_lps_design.md` expected. §7 lists what this language does
*not* include.

---

## 6. The programs

The programs are in LPS2's `examples/le/`. (Until September 2026 they were in
LE2's `examples/lps/`.) For each program in the table below, LE2's
`testing/fixtures/lps/` holds `NAME.expected.lpsw`, the internal form that
`le_lps.pl` must produce, and `testing/lps_test.pl` compares the two term by
term, up to the renaming of variables (`variant/2`).

| program | what it is for |
|---|---|
| `rock_paper_scissors_minimal.le` | the first example: events, actions, fluents, updates, denials |
| `rock_paper_scissors_base.le` | the second example: aggregates, initiate, ordinals |
| `rock_paper_scissors_ethereum.le` | the third example: prolog events, composite events, `l_int` |
| `goat.le` | composite events, recursive decomposition |
| `prospective_goat.le` | the prospective form, the acceptance test (§5) |
| `goat_declarative.le` | `achieve`, planning mode |
| `badlight.le` | `display/2` in a companion `.lps` (§3.11, §7) |
| `bank_transfer.le` | the standard "contract" shape |
| `dining_philosophers.le` | actions at the same time, preconditions on sets of actions |
| `fire_simple.le` | the smallest useful reactive rule |
| `map_colouring.le` | many timeless rules, little state |
| `loan_agreement.le` | real time, dates, a legal text as its source |
| `escrow.le` | more than two parties, obligations |
| `delivery_delay.le` | deadlines and the time since an event |
| `life.le` | intensional fluents on a grid, the most difficult case. All the rules are in English: the neighbours of a cell are timeless rules, and a count (§3.6) gives the number of them that live. The companion has only the picture |
| `token.le` | `; 0 by default`, a named constant, no written times, a law with a label, an airdrop to a list |
| `fee_token.le` | `extends token`, and a law that replaces the law of the base |
| `functions.le` | `the functions are:` (§2) |
| `eating_and_sleeping.le` | two reactive rules that cannot act together, and a constraint that starts with `it is not the case that` (§3.7) |
| `underground2.le` | the emergency notice of the London Underground: a goal, two ways to achieve it, and a constraint |

On 8 December 2026, 17 of these 18 programs translated exactly to their expected
internal form. The exception was `life.le`: its expected form in LE2 dates from
16 September 2026, before the program's rules were rewritten in English on
1 December 2026, and has not been recorded again.

The **round trip** translates English to the internal form, back to English,
and to the internal form again (`LE → internal → LE → internal`); the two
internal forms must be equal term by term under `variant/2`.
`testing/lps_roundtrip.pl` runs this check on every document in `examples/le/`,
and `le_lps_write.pl` explains what it shows and what it does not. On 8 December
2026, 21 of the 23 documents passed. The other two, `delivery_delay.le` and
`loan_agreement.le`, are excluded for the same reason, recorded in the test: a
calendar date is a *constant* in them (`2018-04-01`), and a date constant has no
form in Logical English, so the system cannot write it back.

On the same day, 16 of the 18 programs *ran* to `success` under LPS2
(`./lps run examples/le/NAME.le` with `LPS_LE2_DIR` set). The two that did not:

- `prospective_goat.le` ends in `failure`, as its original,
  `legacy_lps1/examples/forTesting/prospectiveGoat.pl`, does under the same
  engine; the aim is to agree with the original.
- `rock_paper_scissors_minimal.le` ends in `failure`, where the original ends in
  `terminated(unknown)`. The original has one rule that this version lacks,
  `If a number is sent to some body from T1 to T2 then lps_terminate from T2 to T3`:
  `lps_terminate` is an instruction to the engine with no form in English, and
  this document records the difference instead of inventing a form.

---

## 6a. Turning an older program into a document

An LPS program in the older, Prolog-like syntax (a `.lps` file) can be rewritten
as a Logical English document with the same meaning, in two ways:

- In the editor, select **Misc ▸ Convert to Logical English…**. The document
  opens in a new tab with the program's name and the extension `.le`; save it
  where you want it.
- On the command line, run `lps le PROGRAM`, which writes the document to the
  screen, or to a file with `--out FILE`.

The older syntax has no templates, so the converter writes one template for each
relation in the program from the words of the relation's name: `pick_up(Who,
What)` becomes `*a thing* picks up *a second thing*`, connected back to the name
with `; known as pick_up`. The words are a guess at English; the connection
carries the meaning, so the converted document runs exactly as the program did.
`tools/lps_to_le_test.pl` checks this by running both and comparing the results
cycle by cycle.

Better words can be given in a *wording file* beside the program, with the
program's name and the extension `.wording`: one line for each relation, its
name, a colon and its template, as in
`tools/kowalski_fixtures/underground.wording`:

```
press_alarm: the passenger presses the alarm
in_station: the train is at the station
```

The converter then writes `when the passenger presses the alarm then the driver
is alerted.` A relation that the file does not list gets the guessed words. The
template of a fluent that an `updates` law changes must end in `is *a value*`,
the form an update sentence is written in.

The comments of the program are kept: each one is written above the sentence of
the rule or fact that follows it in the program, and a comment at the top of the
program goes to the top of the document.

The two files can be kept side by side, because the converter's document says
where it came from on its first line:

```
% lps-converted-from: fox_crow.lps
```

This line stops the engine from reading the older file as the document's
companion (§7), which would make it run each rule twice.

**The converter does not guess: it reports what it cannot convert**, before it
writes the document. Each item below is a limit of this surface language, not of
the conversion:

| What | Why | What to do |
|---|---|---|
| drawing rules, `display/2` and `display3d/2` | A list of shapes and coordinates (§3.11). | The same. |
| one name for two kinds of thing, for example `temperature` as an event and as a fluent | Here, the section of its template says whether a sentence is an event, an action or a fluent, and one name cannot be in two sections. | Rename one of them, or keep the program in the older syntax. |
| a term in a term, for example `command(open(case))` | An argument of a sentence holds a name, a number, a date or a list. | Rewrite the relation with one argument for each part. |
| `updates` where the value that changes is not the last argument of the relation | An update is written `... that is <the old value> becomes <the new one>`, which can change only the last argument. | Put the value that changes last. |

Six `.lps` files in `examples/le/` are not separate programs but the
*companions* of Logical English documents. The converter refuses them and names
the document to read instead.

---

## 7. What is out of scope, and why

This document states these limits rather than working around them, as
`docs/project/plan-of-record.md` §I.9.6 asks.

- **`display/2`**, a list of shapes, colours and coordinates (see §3.11). Write
  it in the companion file.
- **Prolog written directly**, such as `findall/3` with a goal of your own,
  `is/2` on a library predicate, and any other text outside the templates. Write
  it in the companion file, as `docs/project/plans/le_lps_design.md` §5
  recommended (choice (ii)).
- **Priorities between rules.** `reactive_rule/3` has no form in English, and
  none of the older programs uses a priority.
- **`unserializable/1`**, an instruction about tracing rather than a statement
  about the program's subject.
- **Real-time settings other than the three in §2.** The `simulatedRealTime*`
  settings are controls for test runs.
- **`lps_terminate` and the other system actions**, which are instructions to
  the engine rather than statements about the program's subject. See the note
  about `rock_paper_scissors_minimal.le` in §6.

Two more limits come from LE2, not from LPS:

- **Write as names only the values that you add or multiply**:
  `a total = price + tax`, not `a total = the price + the tax`. LE2 always reads
  arithmetic this way (`examples/moreExamples/numbers.le`). Write comparisons
  with symbols too, as in `the amount >= 10`: when LE2 matches the words against
  a template, it does not distinguish `is greater than or equal to` from
  `is greater than`, and selects the shorter.
- **A template must not contain a word that starts a section**: `contract`,
  `knowledge`, `templates`, `fluents`, `events`, `actions`, `predicates`,
  `ontology` and `target`. LE2 reads such a word as the start of a new section
  and reports the template as incomplete. Write
  `the lender calls off the loan`, not `the lender cancels the contract`.

The rule for companion files: the system compiles `foo.le` and `foo.lps`
together, the `.le` part first. The `.lps` part is in the ordinary, Prolog-like
LPS syntax, and the editor treats it as an ordinary `.lps` file. Nothing goes
secretly through the English.

## 8. What has no LPS reading is refused

The system translates the whole of a document into LPS, or nothing. If any issue
is an error, whether a mistake in the document or a construct with no meaning in
LPS, `le_lps_module/5` writes **no LPS text**, and neither do the functions that
use it: `getLps`, LPS2's `le_compile`, Deploy as Solidity, and the exporters that
read the LPS translation. The issues, each attached to its sentence, give the
reason. An LPS program whose meaning differed from its document would be worse
than no program.

The part that writes the LPS text turns the conditions that LPS can run into LPS
forms: comparisons, arithmetic, list membership, and aggregates (§4). Any other
condition would pass through unchanged and without a time, and LPS2 would then
call it as a relation of the program. So the system looks for the remaining
Logical English before it writes anything, and reports it as the error `not_lps`
(`not_lps_issues/3`):

- `for all cases in which … it is the case that …`, which says something about
  all cases together, and any other condition that could not be turned into an
  LPS form;
- an `or` of fluents or events in a place where LPS cannot read it (§4);
- the built-in conditions of Logical English that LPS cannot use, such as
  arithmetic on dates (`… days after …`), decision tables and `the minimum of …`:
  that is, any remaining `le_` goal;
- a condition on a template that the reasoner can assume (`; unknown`) or decide
  about itself: LPS assumes nothing, so such a condition would always fail;
- a condition that an outside service answers (`; via service`).

Every other conversion of a program into another language refuses in the same
way (docs/dev/migration.md, "Exporting: the check before the text").
