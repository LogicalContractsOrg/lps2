# Drools and LPS

*Kind: migration guide · Audience: Drools developers who write DRL · Status: current (checked 2026-12-08)*

This guide is for developers who write rules in DRL, the Drools Rule Language, and
want to run a rule base as a program of LPS, the Logic Production System, or read it
as Logical English. You open a `.drl` file and get its *twin*: each rule becomes a
reactive rule of LPS, and each `insert`, `modify` and `delete` in a consequence
becomes an event with a causal law that says what it changes. LPS2 then runs the
twin cycle by cycle on your facts, shows the working memory after each cycle, and
explains why each fact is there. A rule base that only inserts facts also becomes a
timeless decision service in Logical English. There is no way back to DRL. Java in
the RHS, the order that salience and agenda groups impose, and several conditional
elements are not translated; the main limits are in the first table below.

## Contents

- [At a glance](#at-a-glance)
- [A small example](#a-small-example)
- [Try it](#try-it)
- [How Drools maps to Logical English for LPS](#how-drools-maps-to-logical-english-for-lps)
- [Differences in meaning](#differences-in-meaning)
- [What is not translated](#what-is-not-translated)
- [How the translation was checked](#how-the-translation-was-checked)
- [The published twins](#the-published-twins)
- [See also](#see-also)

## At a glance

| | |
|---|---|
| Reads | a `.drl` file: `declare` blocks (without them, the fields that the rules use); rules with their attributes, patterns and constraints, `not`, `exists`, `or`, `accumulate` (`sum`, `count`, `min`, `max`), `insert`, `insertLogical`, `modify`, `delete` and `retract`. Optionally, a wording table `<name>.wording` beside it (see [Words](#words-the-wording-table)) |
| Writes | Logical English for LPS (a `.le` document that LPS2 runs) and a ledger, `<name>.ledger.md`, with a verdict for each rule. For a rule base that only inserts facts, also `<name>_decision.le`, a timeless Logical English program. LPS2's own reader writes the same reading in LPS's own notation (`.lps`) |
| Needs | For the Logical English: Logical English 2 (LE2) with LPS2 beside it, as on the hosted service. For LPS2's own reader: LPS2 alone. No Java: the translators read the DRL text and do not run Drools |
| Main limits | Java in the RHS is not run, and that includes a setter followed by `update( $p )`: write such a change as a `modify` block. `global`, `function` and `query` are dropped, each with a residue row of the ledger. `eval`, `forall`, `collect`, `from` and `average` leave their rule untranslated. Salience and agenda groups give no order. A rule whose `modify` leaves its own LHS true fires again on every cycle. See [Differences in meaning](#differences-in-meaning) and [What is not translated](#what-is-not-translated) |
| Checked against | A KIE session of Drools 10.2.0 (Apache KIE, incubating) on Java 21, running each published rule base on its working memory and its driver's steps |
| Result | The five published twins end, under LPS2, with the working memory that Drools ends with (5 of 5 rule bases); the one decision service gives the two facts that Drools inserted (8 December 2026) |
| Twins | `examples/migration/drools/` in LPS2: five twins, and five simplified rule bases in `drl/` for LPS2's own reader |
| Licence of the twins | Apache License 2.0. Two rule bases and their Java classes are examples of Drools, unchanged, with Apache KIE's notices in `sources/NOTICE.txt` |

There are two translators, and they read DRL the same way. The *Logical English
translator* is in LE2's repository, `migration/drools/`; it is what this guide
mostly describes, and its twins are the ones compared with runs of Drools. It builds on *LPS2's own
reader*, `src/syntax/lps_drools.pl` in LPS2, which turns a `.drl` into an LPS
program directly (see [LPS2's own reader](#lps2s-own-reader)). Both are open source
under the Apache License 2.0. Developer detail (the files, the Drools harness, how
to run the tests, the history) is in the translator's
[README](https://github.com/LogicalContractsOrg/LogicalEnglish2/blob/main/migration/drools/README.md).
The words *twin*, *ledger*, *residue block* and the three verdicts are defined in
[the ideas you will meet](https://le2.logicalcontracts.com/docs/user/integrations/index.md#the-ideas-you-will-meet),
and the words of LPS (*fluent*, *event*, *causal law*, *reactive rule*, *cycle*) in the
[glossary](../reference/glossary.md). Drools is a project of Apache KIE
(incubating), which took no part in this work and did not review it.

## A small example

`shipping.drl` ships an order when there is stock, then drops the order once its
shipment exists. It uses `declare`, an `insert`, two `modify` blocks and a
`delete`, and it is valid DRL that Drools 10 compiles and runs:

<!-- from: examples/migration/drools/shipping/sources/shipping.drl -->
```drl
// shipping.drl — LPS2's rule base (examples/migration/drools/drl/shipping.drl in
// LPS2), written out as valid DRL so that Drools runs it: insert, modify and delete.
package shipping;

declare Order
    id : String
    state : String
end

declare Stock
    item : String
    level : String
end

declare Shipment
    order : String
end

rule "an order with stock ships"
    when
        $o : Order( $id : id, state == "placed" )
        $s : Stock( level == "available" )
    then
        insert(new Shipment($id));
        modify( $o ) { setState("shipped") }
        modify( $s ) { setLevel("low") }
end

rule "a shipped order is no longer pending"
    when
        $o : Order( $id : id, state == "shipped" )
        Shipment( order == $id )
    then
        delete( $o );
end
```

This is the twin that the translator wrote for it, with its header omitted (lines 1
to 15: a title, and the disclaimer that every twin carries). The translator was
given the working memory `Order("o1", "placed")`, `Stock("widget", "available")`.
It wrote that memory as the `initially` sentence near the end: the facts that hold
at the start, before the first `fireAllRules()`.

<!-- from: examples/migration/drools/shipping/shipping.le lines 16-70 -->
```
the target language is: lps.

the maximum time is 10.

the actions are:
    the order with id *an id* and state *a state* ends; known as order_ends.
    the state of the order with id *an id* becomes *a state*; known as order_state_becomes.
    a shipment starts for *an order*; known as shipment_starts.
    the level of the stock becomes *a value*; known as stock_level_becomes.

the fluents are:
    there is an order with id *an id* and state *a state*; known as order.
    there is a stock with level *a value*; known as stock.
    there is a shipment for *an order*; known as shipment.

the knowledge base shipping includes:

the text of the rule base is at "sources/shipping.drl".

% Rule "an order with stock ships"
rule an_order_with_stock_ships:
if there is an order with id an id and state placed
    and there is a stock with level available
then a shipment starts for the id
    and the state of the order with id the id becomes shipped
    and the level of the stock becomes low.

when a shipment starts for an order
then there is a shipment for the order.

when the state of the order with id an id becomes shipped
then there is an order with id the id and state shipped
    and it is not the case that there is an order with id the id and state placed.

when the level of the stock becomes low
then there is a stock with level low
    and it is not the case that there is a stock with level available.

% Rule "a shipped order is no longer pending"
rule a_shipped_order_is_no_longer_pending:
if there is an order with id an id and state shipped
    and there is a shipment for the id
then the order with id the id and state shipped ends.

when the order with id an id and state shipped ends
then it is not the case that there is an order with id the id and state shipped.

initially there is an order with id o1 and state placed
    and there is a stock with level available.

% Drools (a KieSession on the same working memory and steps) fired 2 rule(s) and ended with
% (its facts as this twin's fluents):
%   - shipment(o1)
%   - stock(low)
% The twin's final state under LPS2 (`lps state`) is compared with it by test_drools.pl.
```

Read the twin from the declarations down:

- Each declared type became a fluent: `there is an order with id *an id* and state
  *a state*`. The fields keep their `declare` order. The `known as` name (`order`) is
  the one LPS2 uses internally and in its run output.
- `the knowledge base shipping includes:` starts the rules. `the text of the rule base
  is at …` records where the DRL is kept; it does not change what the program does,
  and you do not need to write it.
- `Stock` lost its `item` field. Every stock in this working memory has the item
  `widget`, so the field distinguishes no two facts, and the translator leaves it
  out; the ledger records this. Open the file without a working memory and the
  field stays (see [Try it](#try-it)).
- Each rule became a reactive rule: `if` its LHS holds, `then` the events of its RHS
  happen together, because an RHS is one block.
- Each change to working memory became an event with a causal law, a
  `when … then …` sentence. The `insert` is a shipment that starts; each `modify` is
  a field that becomes its new value, so the law both adds the new fact and ends the
  old one; the `delete` is the order that ends.
- The two rules are *encoded* in the ledger: nothing in them was approximated or
  left out.

### One run, compared with Drools

The engine runs in cycles. A rule that fires on the state at cycle 1 makes its
events happen from cycle 1 to cycle 2, and their effects hold from cycle 2. So the
first rule fires at cycle 1, the order is shipped at cycle 2, the second rule fires
at cycle 2, and the order is gone at cycle 3. This is the run on the command line,
from an LPS2 checkout with LE2 checked out beside it (cycles 4 to 10, which repeat
cycle 3, omitted):

```sh
LPS_LE2_LIB=<your LE2 checkout> ./lps run examples/migration/drools/shipping/shipping.le
```


```
fluents/0        [order(o1,placed),stock(available)]
fluents/1        [order(o1,placed),stock(available)]
events/2         [shipment_starts(o1),order_state_becomes(o1,shipped),stock_level_becomes(low)]
fluents/2        [shipment(o1),order(o1,shipped),stock(low)]
events/3         [order_ends(o1,shipped)]
fluents/3        [shipment(o1),stock(low)]
```

Each `events/N` line lists the events that happened from cycle N−1 to cycle N, and
the `fluents/N` line is the working memory at cycle N. Drools, given the same two
facts in a KIE session and one call of `fireAllRules()`, fires the same two rules in
the same order. The translator's Drools harness, a KIE session with an agenda
listener that logs each firing, records this in `sources/shipping.drools.json`
(re-run it as [How the translation was checked](#how-the-translation-was-checked)
shows):

| | Drools 10.2.0 | The twin under LPS2 |
|---|---|---|
| First firing | `an order with stock ships`: inserts `Shipment("o1")`, updates `Order("o1", "shipped")` and `Stock("widget", "low")` | cycle 1 to 2: `shipment_starts(o1)`, `order_state_becomes(o1,shipped)`, `stock_level_becomes(low)` |
| Second firing | `a shipped order is no longer pending`: deletes `Order("o1", "shipped")` | cycle 2 to 3: `order_ends(o1,shipped)` |
| Final working memory | `Shipment("o1")`, `Stock("widget", "low")` | `shipment(o1)`, `stock(low)` |

Apart from the `item` field that the twin leaves out, the two final working
memories hold the same facts. The tests compare final working memories.

LPS2 also explains each fact. Asked why there is a shipment for `o1` at cycle 3, it
names the event, the causal law and the rule, each with its line in the twin. "At
cycle 1" is the cycle in which the rule fired; the event runs from 1 to 2:

```
$ ./lps explain examples/migration/drools/shipping/shipping.le --ask "why(holds(shipment(o1)),3)"
[holds]
shipment(o1) holds at cycle 3
  initiated at cycle 1 and has persisted since — by happens(shipment_starts(o1),1,2)
    initiated causal law at src(examples/migration/drools/shipping/shipping.le,42,0,le) — initiated(happens(shipment_starts(A),B,C),shipment(A),[])
    from the goal created by a reactive rule (goal 1) — consequent [happens(shipment_starts(o1),1,A),happens(order_state_becomes(o1,shipped),1,B),happens(stock_level_becomes(low),1,C)]
      rule at src(examples/migration/drools/shipping/shipping.le,36,0,le) — if [holds(order(A,placed),B),holds(stock(available),B)] then ...
```

The command line answers in LPS2's internal form, with the `known as` names. In the
editor you ask the same question by right-clicking the bar of the fluent on the
**Timeline**, and each line number is a link into the program.

## Try it

On the hosted service the translators are available to every signed-in visitor
(see [the sign-in](index.md#the-ideas-you-will-meet)). On your own installation,
start LPS2 with LE2 beside it ([Logical English](../guide/ide.md#logical-english) in
the guide to the editor).

To run the published example:

1. Open <https://lps2.logicalcontracts.com/ide?example=migration/drools/shipping/shipping.le>,
   or select **File ▸ Open example from server…** and open *drools twin: shipping*.
2. Click **Run**, then open the **Timeline**. The lanes show the order, the stock and
   the shipment cycle by cycle.
3. Right-click the bar of the shipment and read the explanation.
4. Select **View ▸ The original this was converted from** to see `shipping.drl`.

To translate a rule base of your own into Logical English:

1. In the Logical English editor (<https://le2.logicalcontracts.com/editor/index.html>),
   select **File ▸ Open…** or **File ▸ Import from Another System…**, and select the
   `.drl` file.
2. Read the comment at the top of the document that opens. It counts the rules
   encoded, approximated and kept as residue, and names `<name>_decision.le` when the
   rule base only inserts facts.
3. Add your working memory as an `initially` sentence (the facts before the first
   `fireAllRules()`) before the end of the document. Use the fluents of the `the fluents are:` section, not your Java
   classes: `there is a stock with item widget and level available`.
4. Select **Misc ▸ Run in LPS**. LPS2 opens the program and runs it.

A file that you open yourself differs from the published twin in three ways: it has
no `initially` sentence, it has no record of a Drools run, and it keeps the `item` of
the stock (`there is a stock with item *an item* and level *a value*`), because
without a working memory the translator cannot see that the field distinguishes no
two facts. **File ▸ Show the Original…** shows the DRL.

### LPS2's own reader

In the LPS2 IDE, **File ▸ Open…** on a `.drl` file uses LPS2's own reader, even
where LE2 is installed, and opens `<name>.lps`, an LPS program in LPS's own
notation. The reader is quicker to use when you want to run a rule base and do not
need the Logical English or the ledger. For `shipping.drl` it writes the program
below; like the Logical English editor's **File ▸ Open…**, it has no working memory,
so it keeps the stock's `item`:

```
fluents order(_,_), stock(_,_), shipment(_).
actions order_ends(_,_), order_state_becomes(_,_), shipment_starts(_), stock_level_becomes(_,_).

if   order(A,placed) at T1, stock(B,available) at T1
then shipment_starts(A) from T1 to T2, order_state_becomes(A,shipped) from T1 to T3, stock_level_becomes(B,low) from T1 to T4.

shipment_starts(A) from T1 to T2 initiates shipment(A).
order_state_becomes(A,shipped) from T1 to T2 updates placed to shipped in order(A,placed).
stock_level_becomes(A,low) from T1 to T2 updates available to low in stock(A,available).

if   order(A,shipped) at T1, shipment(A) at T1
then order_ends(A,shipped) from T1 to T2.

order_ends(A,shipped) from T1 to T2 terminates order(A,shipped).

maxTime(8).
```

Above the program, a comment lists what the reader did not translate and gives the
shape of the `initially` line that the rule base needs:
`initially order(Id, State), stock(Item, Level), shipment(Order).` Write
`initially order(o1, placed), stock(widget, available).` before `maxTime(8).` and
click **Run**. On the command line the same is

```sh
./lps drools examples/migration/drools/shipping/sources/shipping.drl --facts "order(o1,placed), stock(widget,available)"
```

which prints any warnings of the reader (there are none for this file) and then the
run; `--max-time N` changes the
default of 8 cycles. **File ▸ Open example from server…** also lists the folder
*Drools rule bases* (`examples/migration/drools/drl/`): five small rule bases written
for the reader in a simplified DRL, with unquoted values and without semicolons,
which Drools itself does not accept. The `discount`, `insurance` and `shipping` twins
are the same rule bases in valid DRL.

The reader differs from the Logical English translator in one place. A statement
of Java in a consequence becomes the action `java_leaf(RuleName)`, which changes
nothing but shows on the **Timeline** where the Java would run; the translator
writes a comment instead. A `not` over a pattern with a comparison is the same in
both: `it is not the case that` with the pattern and the comparison below it.

## How Drools maps to Logical English for LPS

The table follows a DRL file from top to bottom. "The reader" is LPS2's reader, on
which the Logical English translator is built; where the two differ, the note says so.

| DRL | Logical English for LPS | Note |
|---|---|---|
| `package`, `import` | Nothing | |
| `global`, `function`, `query` | Nothing | Left out, with a residue row of the ledger for each: see [What is not translated](#what-is-not-translated) |
| `declare Fire room : String end`, or a Java class | A fluent: `there is a fire in *a room*; known as fire.` | Fields in declaration order; see [Facts as states of the world](#facts-as-states-of-the-world) |
| A `boolean` field (`Sprinkler.on`) | A fluent of its own: `the sprinkler in *a room* is on` | `on == false` is its negation |
| `rule "…" when … then … end` | A reactive rule: `if … then …`, with a comment that gives the rule's name | |
| `Type( field == "v", $x : other )` | `there is a type with field v and other an x` | A `$` binding is a variable of the sentence |
| `age > 25`, `!=`, `<`, `>=`, `<=`; `&&` | A comparison among the conditions: `and the age > 25` | |
| A field of another pattern's fact (`s.room`, `room == $r`) | The same variable in both sentences | |
| `not Alarm()` | `it is not the case that an alarm is on` | |
| `exists Fire()` | `there is a fire in a room` | A pattern, with a variable that nothing uses; see [Differences in meaning](#differences-in-meaning) for how often it fires |
| The conditional element `or`: `A() or B()`; `not( A() or B() )` | One reactive rule for each alternative, as Drools makes one subrule for each; `not A` and `not B` | |
| `\|\|` inside a constraint: `Person( age < 18 \|\| age > 65 )` | Also one reactive rule for each side | Drools has one constraint and one activation. When both sides hold, the twin's two rules make the same change, which happens once; see [Differences in meaning](#differences-in-meaning) |
| `$t : Number( intValue > 100 ) from accumulate( Order( $v : value ), sum( $v ) )`, or `accumulate( …; $t : sum( $v ); $t > 100 )` | `a total is the sum of each a value such that there is an order with id an id and value the value and the total > 100` | Also `count`, `min`, `max`. `each a value` is how Logical English names the value collected |
| `salience 10` | A comment on the rule | *Approximated*: LPS has no conflict resolution |
| `no-loop`, `lock-on-active`, `enabled false`, agenda and calendar attributes | See [Rule attributes](#rule-attributes) | |
| `insert(new Alarm())` | An event and its law: `an alarm starts` with `when an alarm starts then an alarm is on.` | The rule gets a condition that the fact is not there yet; see [Firing once](#firing-once) |
| `insertLogical(new Hope())` | An intensional fluent: `there is a hope at a time if …` | See [Truth maintenance](#truth-maintenance) |
| `modify( $s ) { setOn( true ) }` | `the sprinkler in *a room* turns on`, which starts `the sprinkler in the room is on` | `setOn( false )` stops it |
| `modify( $o ) { setState( "shipped" ) }`, or `{ state = "shipped" }` | `the state of the order with id *an id* becomes *a state*`, which ends the old fact and starts the new one | |
| `delete( $o )`, and the deprecated `retract( $o )` | `the order with id *an id* and state *a state* ends`, with `when … then it is not the case that …` | |
| A value computed in Java (`$c.getCount() + 1`, `$total.intValue()`, `$p.getName()`) | Computed in the conditions: `a second count = count + 1` | See [Values computed in Java](#values-computed-in-java) |
| Other Java in the RHS | A comment on the rule; a residue block when the whole consequence is Java | The reader: the action `java_leaf(RuleName)` |
| The working memory that your Java code inserts | `initially …` | Written by the translator for the published twins; you add it for your own file |
| `insert` and `delete` by your Java code between two calls of `fireAllRules()` | Events of the environment in a scenario, ten cycles apart: `a fire starts in kitchen from 10 to 11.` | Published twins only |

### Facts as states of the world

The twin describes the world that the working memory describes: the insertion of a
`Fire` is a fire that starts, its deletion is the fire that ends, and a `modify` that
sets `on` to true is a sprinkler that turns on. The default words state what holds
and what happens; a [wording table](#words-the-wording-table) gives better ones.

A fact of the twin is identified by its field values. In Drools' default identity
mode, two objects with the same field values are two facts; in the twin they are one
fluent, as they would be in a KIE base with `equalityBehavior` set to `equality`. The
translator does not invent names for objects.

A field that every fact gives the same value distinguishes no two facts, and the
translator leaves it out, with a ledger entry: in the Drools fire example every
`Alarm` is `new Alarm( "house1" )`, so the twin's alarm is just *an alarm is on*.
When the working memory is known (the published twins), the translator looks at its
facts, at the facts the rules insert, and at the driver's steps. When it is not
known (a file you open), it leaves out a field only for a type that the rules insert,
and keeps every field that a condition compares with a value, such as
`tier == "gold"`, because those facts come from outside the rule base.

A type with no `declare` has only the fields that the rules mention: in constraints,
in references from other patterns (`s.room`), and in getters in the Java
(`politician.getName()`). The translator warns that two facts that differ only in
another field become one. The published twins were made with their Java classes;
for your own file, add a `declare` for each type that the warning names.

### Firing once

LPS has no refraction: it evaluates every reactive rule on every cycle and fires it
while its LHS holds. A rule whose RHS modifies a field that its own LHS constrains
(`state == "placed"` becomes `"shipped"`), or deletes a fact it matched, stops
matching by itself, in both systems. A rule whose only change is an insert does not,
so the translator adds one condition: that the inserted fact is not there yet. In the
fire example, `RaiseAlarm` gets `and it is not the case that an alarm is on`, and its
comment says why. A rule that already has such a `not` in its DRL gets nothing more.
A rule whose `modify` leaves its LHS true gets no condition; see
[Differences in meaning](#differences-in-meaning).

### Truth maintenance

`insertLogical` becomes an *intensional fluent*: a fluent defined by a rule from
other fluents, which holds exactly while that rule's conditions hold. The
honest-politician example of Drools becomes:

<!-- from: examples/migration/drools/honest_politician/honest_politician.le lines 33-34 -->
```
there is a hope at a time if
    the politician called a name is honest at the time.
```

An event cannot start or end an intensional fluent. So if another rule also inserts,
modifies or deletes facts of the same type, or the working memory holds such facts
at the start, the type is read as an ordinary insert, with a warning that the fact is
never withdrawn.

### Rule attributes

| Attribute | In the twin |
|---|---|
| `no-loop` | A value guard, not Drools' `no-loop`: the condition that the field does not already have the new value. For `modify( $a ) { setBalance( 100 ) }`, `and the balance is different from 100`, so the rule fires once, as with `no-loop`. When the new value is computed from the old one (`setCount( $c.getCount() + 1 )`), no such guard exists, so `no-loop` is not translated, with a warning |
| `lock-on-active` | Read as `no-loop`, with a warning: activations made by other rules' changes are not blocked |
| `enabled false` | The rule is left out, and a comment says so |
| `salience` | A comment; a salience that is an expression is read as no salience, with a warning |
| `agenda-group` (other than `"MAIN"`), `ruleflow-group`, `auto-focus`, `activation-group` | Not translated, with a warning each: the rule is read as if its group always had the focus, and an activation group does not cancel the other activations of its group |
| `date-effective`, `date-expires`, `calendars`, `timer`, `duration` | Not translated, with a warning each: the rule fires on each match, immediately |
| `dialect` | Ignored. The reader reads `modify` blocks in both forms, setters and `field = value` |

Each attribute not translated is named in the rule's comment and makes its ledger
entry *approximated*. What these readings were checked against is in
[How the translation was checked](#how-the-translation-was-checked).

### Values computed in Java

The translator computes a value in a change when the value is a bound variable, a
field of a bound fact read with a getter (`$p.getName()`, `$p.isOn()`), an
`xValue()` of a number (`$total.intValue()`), or arithmetic on such values. For
`modify( $c ) { setCount( $c.getCount() + 1 ) }` the new count is computed in the
rule's conditions. Any other expression (`$p.getName().toUpperCase()`,
`Math.max( a, b )`, `"Dear " + $name`) is Java: the change is left out, with a
warning that names the value, and the translator never replaces it with a constant.

### Words: the wording table

The default words are plain (`an alarm starts`). A wording table, a file
`<name>.wording` beside the DRL, gives better ones. Each line starts with the name that
the default reading gives a fluent or an event (the twin's declarations list them),
then the words, with a place `*a …*` for each value, and optionally `known as` and
the LPS name. This is the table of LPS2's simplified fire alarm:

<!-- from: examples/migration/drools/drl/fire-alarm.wording lines 3-5 -->
```
alarm: an alarm is on
alarm_starts: an alarm goes on; known as alarm_goes_on
alarm_ends: the alarm goes off; known as alarm_goes_off
```

A line with the wrong number of places, or for something that the rule base does not
have, gets a warning and is ignored. LPS2's reader uses only the `known as` names. In
the LPS2 IDE, select the `.drl` and the `.wording` together in **File ▸ Open…**; a
`.wording` opened alone opens nothing. The Logical English editor's **File ▸ Open…**
takes the `.drl` alone and uses the default words; the published twins were built
with their tables.

### The decision service

A rule base with no `modify` and no `delete` only draws conclusions, as a decision
service does. For such a rule base the translator also writes `<name>_decision.le`, a
timeless Logical English program (`the target language is: prolog.`) that LE2 runs
and questions. Each DRL rule becomes one rule, in salience order, with its name and
salience in the comment above it. The `not` that a rule uses to fire once for each
case (`not Discount( customer == $customer )`) is left out, because a timeless rule
draws its conclusion once. Where a rule's conditions do not already exclude those of a
rule of higher salience, the translator adds `it is not the case that` with the other
rule's own conditions, so that only the first rule by salience applies to a case.
From the discount twin:

<!-- from: examples/migration/drools/discount/discount_decision.le lines 26-36 -->
```
% Rule "Gold customers with a large order get the best rate" (salience 10)
there is a discount for a customer with rate a value if
    there is an order for the customer with size large
    and there is a customer called the customer with tier gold
    and the value is equal to best.

% Rule "Everyone else with a large order gets the standard rate" (salience 5)
there is a discount for a customer with rate a value if
    there is an order for the customer with size large
    and it is not the case that there is a customer called the customer with tier gold
    and the value is equal to standard.
```

The second rule's DRL already says `not Customer( name == $customer, tier == "gold" )`,
so no condition was added. In the published twin, the scenario is the Drools run's
working memory, and the facts that Drools inserted are its expected answers. A
decision service from your own file has an empty scenario: add the facts before you
run its tests.

## Differences in meaning

- **Conflict resolution.** LPS fires every rule whose LHS holds in a cycle, together,
  on the same state; salience, agenda order and the engine's order among rules of
  equal salience play no part. A rule base whose result depends on which rule fires
  first can end differently. In `honest_politician`, `Corrupt the Honest` matches all
  four politicians at once: Drools fires its four activations one by one, and the twin
  makes the four changes together, in cycle 2. The final state is the same.
- **A `modify` that leaves its LHS true.** Drools is property reactive by default: a
  `modify` re-activates a pattern only if it changes a field that the pattern
  constrains. LPS has no such rule, so the twin fires the rule again on every cycle
  until the maximum time. For example, with
  `when Fire() $c : Counter( name == "c" ) then modify( $c ) { setN( $c.getN() + 1 ) }`
  and two fires, Drools 10.2.0 fires twice and ends with `n` = 2; the twin adds 1 on
  every cycle. Give such a rule a condition that its own change makes false.
- **The same change, once per cycle.** Within one cycle, rule instances that would
  make the same change make it once. So `exists Fire()` and a `||` split into two
  rules behave as in Drools in that cycle, but a positive pattern that matches several
  facts, each activation making the same change, counts once where Drools fires once
  per fact (in the example above, `n` goes up by 1 per cycle, not by 2).
- **Firing once after an insert.** The condition that [Firing once](#firing-once) adds
  to a rule whose DRL has no `not` of its own is not refraction. If another rule
  deletes the inserted fact while the rule's LHS still holds, the twin fires the rule
  again, where Drools, with the matched facts unchanged, does not.
- **`no-loop`.** On a fact where the change is already made, Drools fires the rule
  once (a `modify` that changes nothing); the twin does not fire it. The final state
  is the same.
- **Agenda groups, calendars and timers.** A rule in an agenda group that never gets
  the focus fires in the twin. A rule with a timer fires in the twin at once.
- **Facts.** Two objects with the same field values are one fluent, and a field left
  out cannot take another value until you translate again with facts that show it
  (see [Facts as states of the world](#facts-as-states-of-the-world)).
- **The decision service.** The translator lets only the first rule by salience apply
  to a case in every rule base that only inserts. If your rules do not guard
  themselves with a `not` of the type they insert, Drools can insert one fact for each
  rule that matches, where the decision service draws only the first conclusion.
- **Time.** A rule base has no clock. A twin runs for the cycles that
  `the maximum time is …` gives: 10, or 30 for `fire_alarm`, whose driver steps are ten
  cycles apart; LPS2's reader writes `maxTime(8)`. Raise it if your facts need more
  cycles.

## What is not translated

| In the DRL | What you see | What to do |
|---|---|---|
| A consequence that is only Java (`System.out.println(…)`) | A residue block, `% RESIDUE <id> BEGIN … END`, with the Java | Nothing, if the Java only reports; otherwise translate it by hand |
| Java beside a change | A comment on the rule with the Java; in LPS2's reader, the action `java_leaf(RuleName)` | The changes of the rule are translated; check that the Java changes no fact |
| A value that is not computed (see [Values computed in Java](#values-computed-in-java)) | The change is left out, with a warning | Compute the value in the conditions, or write the change by hand |
| A setter followed by `update( $p )` | Java: a residue block, or a comment | Write it as `modify( $p ) { setAge( 18 ) }` |
| `eval`, `forall`, `collect`, `from` without `accumulate`, `average`, an `accumulate` with its own `init`/`action`/`result`, `not` over more than one pattern, the prefix form `(or …)`, a constraint that the reader cannot read | The whole rule as a residue block with its DRL and the reason; LPS2's reader leaves the rule out, with a warning | Translate the rule by hand |
| `global`, `function`, `query` | Nothing in the program; a residue row of the ledger for each, with its line. A rule that names a global compares with the global's name | Check that no rule's meaning depends on them; give a global's value in the rule by hand |
| The attributes that are not translated | A comment on the rule and an *approximated* ledger entry | See [Rule attributes](#rule-attributes) |

A residue block is a comment, so the twin runs as if that rule did not exist.

## How the translation was checked

| Check | Against | What was compared | Result | When |
|---|---|---|---|---|
| The five twins | Drools 10.2.0 (a KIE session with an agenda listener, Java 21), on each twin's working memory and driver steps | The final working memory of Drools, read as fluents, against the twin's final state under LPS2 (`migration/drools/test_drools.pl`) | 5 of 5 rule bases end with the same facts | 8 December 2026 |
| The decision service of `discount` | The same Drools run | The two facts that Drools inserted, as the expected answers of the scenario | 2 of 2 | 8 December 2026 |
| LPS2's reader (LPS2's `tools/drools_test.pl`) | Firing sequences written by hand | 18 runs of 13 rule bases (the five of `drl/` and eight that each exercise one construct), cycle by cycle; and 11 checks of how the reader reads a construct (a field kept or left out, the warnings, `or`, `insertLogical`, `no-loop`, the attributes, values in Java) | 18 of 18 runs and 11 of 11 checks as expected | 8 December 2026 |

The 18 rules of the five twins have these verdicts: 10 encoded; 3 approximated,
because of their salience; and 5 left as residue, because their consequence is only a
`System.out.println`. The comparison is of the final working memory, not of the
firing sequence: Drools fired 11 activations in the fire example, among them the
`println` rules that the twin does not have, and the steps of `honest_politician`
differ as described in [Differences in meaning](#differences-in-meaning). None of the
five rule bases depends on the order of firing, and none has a `modify` that leaves
its own LHS true.

To run Drools on the example yourself, build the harness, a Maven project in LE2's
repository (`migration/drools/oracle/pom.xml`, Drools 10.2.0, Java 21), and give it
the specification beside the DRL, which lists the DRL and the working memory:

```sh
cd <your LE2 checkout>/migration/drools/oracle && mvn -q package
cd <your LPS2 checkout>/examples/migration/drools/shipping/sources
<your LE2 checkout>/migration/drools/oracle/drl-oracle.sh shipping.spec.json
```

It prints the record shown in [the small example](#one-run-compared-with-drools),
the same as `shipping.drools.json`. The translator's README says how to rebuild every
twin with a fresh run of Drools.

The hand-written firing sequences of the reader's tests are weaker than a run of
Drools. The expected behaviour of the construct rule bases for `or`, `accumulate`,
`insertLogical`, a `not` with a comparison, the rule attributes and values in Java
was checked once against Drools 10, in September 2026, with valid-DRL versions of the
same rules; the header of `attributes.drl` and `values.drl` says what Drools did.
The five rule bases of `drl/` are not valid DRL, so their sequences were not checked
against Drools; three of them were, in their valid form, as the `discount`,
`insurance` and `shipping` twins.

## The published twins

The twins are in LPS2's `examples/migration/drools/`; **File ▸ Open example from
server…** lists them as *drools twin: …*. Each folder holds the twin, its ledger,
and in `sources/` the DRL, the Java classes if there are any, and the record of the
Drools run (`<name>.drools.json`).

| Folder | Source | What it shows |
|---|---|---|
| `fire_alarm/` | `fire/simple/Fire.drl` of the Drools examples, with its Java fact model and the steps of its Java driver (four rooms; fires start in two, then are put out) | Booleans as fluents of their own, the refraction condition, three `println` rules as residue, a dropped field, the driver as a scenario |
| `honest_politician/` | `HonestPolitician.drl` of the Drools examples | `insertLogical` as an intensional fluent; salience; four politicians corrupted in one cycle |
| `insurance/` | LPS2's rule base, as valid DRL | `modify` of a field |
| `discount/` | LPS2's rule base, as valid DRL | Salience; the decision service, `discount_decision.le` |
| `shipping/` | LPS2's rule base, as valid DRL | This guide's example |
| `drl/` | Five rule bases written for LPS2's reader in simplified DRL, and `fire-alarm.wording` | LPS2's own reader; Drools does not accept these files |

`Fire.drl`, `HonestPolitician.drl` and their Java classes are copied unchanged from
the `drools-examples` module of Apache KIE, under the Apache License 2.0; the
`NOTICE.txt` beside them gives their paths and repeats Apache KIE's attribution
notices. The other rule bases were written for LPS2 and are under the Apache License
2.0, as LPS2 is. `MAKING_OF.md` in the folder says who or what made each file.

## See also

- [Other systems and LPS](index.md) and [the Migration Gallery](gallery.md), with a
  [video](https://www.youtube.com/watch?v=sdb3BJdb5jE) of a Drools twin
- [Logical English for LPS](../reference/le-for-lps.md):
  [causal laws](../reference/le-for-lps.md#34-when--then---causal-laws),
  [reactive rules](../reference/le-for-lps.md#35-if--then---reactive-rules),
  [intensional fluents](../reference/le-for-lps.md#36-intensional-fluents-and-composite-events);
  the [LPS language reference](../reference/lps.md); the [glossary](../reference/glossary.md)
- [Using the editor: the menus](../guide/ide.md#the-menus) and
  [Asking why](../guide/ide.md#asking-why)
- [Logical English for LPS, in LE2's documentation](https://le2.logicalcontracts.com/docs/user/reference/lps-target)
- Drools: the [DRL language reference](https://docs.drools.org/latest/drools-docs/drools/language-reference/index.html),
  [Apache KIE (incubating)](https://kie.apache.org/), and the
  [source code](https://github.com/apache/incubator-kie-drools)
