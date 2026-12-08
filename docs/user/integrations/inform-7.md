# Inform 7 and LPS

*Kind: migration guide · Audience: Inform 7 authors · Status: current (checked 2026-12-08)*

This guide is for authors who write in Inform 7 and want to see what their source
text becomes in LPS, the Logic Production System. We assume that you know Inform
well, its assertions, kinds, either/or properties, rulebooks and the Standard Rules,
and we explain only the LPS side. LPS2 reads the *assertions* of a story: rooms,
things, kinds, properties, the map, doors, where everything starts, and the
`Test me with` script. From them it writes a *story*, a document in Logical English
for LPS that includes LPS2's library for interactive fiction, which you can run, play,
question and fork at any turn. The *rules* (`Before`, `Instead`, `After`,
`Every turn`, persuasion, `Understand` and the rest) are not translated: each is
reported on its line, for you to write again in Logical English. Nothing writes Inform
from LPS. The tutorial [LPS for Inform users](../tutorials/inform-users.md) takes one
story across and finishes it by hand; this guide is the reference for the translation.

## At a glance

| | |
|---|---|
| Reads | One Inform 7 source text: a `.ni` file, the `story.ni` of a project (the command line also takes `.inform`) |
| Writes | A Logical English story on the library `examples/if/world.le` and its turn clock `examples/if/turns.le`, with the `Test me with` script as its scenario. On the command line, also a companion file `.lps` that holds the descriptions |
| Needs | Nothing from Inform: LPS2 reads the source text and does not run Inform. The story is Logical English, so LE2 (Logical English 2) must be beside LPS2; the hosted service has it, and on your own installation LPS2 finds it through `LPS_LE2_LIB` |
| Checked against | The facts of each source's assertions, read by hand; and, for three programs, the events of a hand-written story that was checked against the ideal transcript that comes with Inform's test case. Inform itself was not run |
| Result | All 11 Inform programs translate, run their script to the end and start in a state that holds all 81 facts read by hand; the three event comparisons agree; 7 of 7 checks of single sentences pass (8 December 2026). Details in [How the translation was checked](#how-the-translation-was-checked) |
| Where the stories are | Not stored: LPS2 writes the story each time it opens a source. The 11 sources are in `examples/if/inform/`; finished stories written by hand are in `examples/if/` |
| Licence | The sources: Artistic License 2.0, as Inform. The library and the hand-written stories: Apache-2.0, as LPS2 |

## A small example

*IQ Test* is an example from Inform's Recipe Book, in which Ogg opens a locked case
when the player asks him for the donuts inside. This is the source text as LPS2 keeps
it, with the Recipe Book's prose removed:

<!-- from: examples/if/inform/IQTest.ni -->
```
"IQ Test"

The Donut Shop is a room. "Vibrantly decorated in donut colors: pink, brown, and cream."

Ogg is a man in the Donut Shop. "Ogg is slumped in the corner[if Ogg carries something] with [a list of things carried by Ogg][end if]. He wears a nametag which says 'HELLO MY NAME IS OG.'" Understand "og" as Ogg. Ogg wears a nametag. The description of the nametag is "Sadly misspelled."

The Donut Shop contains a transparent closed openable locked lockable container called a case. The case contains some cake donuts. The donuts are edible.

The matching key of the case is a silver key. The silver key is carried by Ogg.

A persuasion rule for asking someone to try doing something:
	persuasion succeeds.

Before someone opening a locked thing (called the sealed chest):
	if the person asked is carrying the matching key of the sealed chest, try the person asked unlocking the sealed chest with the matching key of the sealed chest;
	if the sealed chest is locked, stop the action.

Before someone taking something which is in a closed container (called the shut chest):
	try the person asked opening the shut chest;
	if the shut chest is closed, stop the action.

The block giving rule is not listed in the check giving it to rules.

Test me with "open case / get donuts / og, get donuts / og, give me the donuts / eat donuts".
```

`./lps inform examples/if/inform/IQTest.ni` printed the following story on
8 December 2026. It is the whole story, 45 lines; the story is not stored, so this
block has no file to be compared with:

```
the target language is: lps.

% iqtest_ni.le — generated from IQTest.ni by src/syntax/lps_inform.pl: Inform's
% assertions as a story on world.le. The rule register is reported, not
% translated; the Test-me script is the scenario.

the maximum time is 24.

the knowledge base iqtest ni includes these resources: world, turns.

the templates are:
    *a thing* is edible.
    *a thing* is transparent.

the knowledge base iqtest ni includes:

donut_shop is a room.
ogg is a person.
case is a container.
case is openable.
case is lockable.
case is transparent.
cake_donuts is edible.
the key of case is silver_key.

initially the turn is 0
    and cake_donuts is in case
    and case is closed
    and case is in donut_shop
    and case is locked
    and ogg carries silver_key
    and ogg is in donut_shop
    and ogg wears nametag
    and player is in donut_shop.

scenario one is:
    the turn begins from 1 to 2.
    the command is to open case from 1 to 2.
    the turn ends from 3 to 4.
    the turn begins from 5 to 6.
    the command is to take cake_donuts from 5 to 6.
    the turn ends from 7 to 8.
    % not translated: "og, get donuts" is not a command of the library
    % not translated: "og, give me the donuts" is not a command of the library
    % not translated: "eat donuts" is not a command of the library
```

The same command wrote the companion file, which holds the three quoted texts:

```
description(donut_shop, "Vibrantly decorated in donut colors: pink, brown, and cream.").
description(ogg, "Ogg is slumped in the corner[if Ogg carries something] with [a list of things carried by Ogg][end if]. He wears a nametag which says \"HELLO MY NAME IS OG.\"").
description(nametag, "Sadly misspelled.").
```

and six notes, one for each sentence that it did not take as an assertion or took
with a reservation (shortened here; each note quotes its sentence in full):

```
IQTest.ni:5: text substitutions kept as written, not evaluated: [if Ogg carries something], [a list of things carried by Ogg], [end if]
IQTest.ni:5: not translated (grammar): … Understand "og" as Ogg
IQTest.ni:11: not translated (rule): … A persuasion rule for asking someone to try doing something:
IQTest.ni:14: not translated (rule): … Before someone opening a locked thing (called the sealed chest):
IQTest.ni:18: not translated (rule): … Before someone taking something which is in a closed container (called the shut chest):
IQTest.ni:22: not translated (rule): … The block giving rule is not listed in the check giving it to rules
```

Each part of the source has its counterpart in the story:

- The four assertion paragraphs became two blocks. Facts that never change, such as
  `case is lockable`, are *timeless*. Facts that play can change, such as where
  things are and whether the case is locked, are *fluents* (facts that hold over an
  interval of time; see the [glossary](../reference/glossary.md)), stated after
  `initially`. The library's templates already cover rooms, containers, keys and
  where things are; `edible` and `transparent` are not in the library, so the story
  declares a template for each.
- Each name lost its article and became one word joined by underscores: `the Donut Shop` is `donut_shop`, and
  `some cake donuts` is `cake_donuts`. `The donuts are edible.` found `cake_donuts`
  because a later sentence may use the end of a name, as in Inform.
- The player was not placed, so the player starts in the first room, as in Inform.
- The script became `scenario one`: each command that the library knows is one turn
  of four *cycles* (the engine's steps). The three commands that the library does
  not know, a request to Ogg and the verb `eat`, stayed as comments, and their turns
  are empty. `the maximum time is 24` is four cycles for each of the five commands,
  and four more.
- The rules are missing. Without them the story is IQ Test's world, not IQ Test's
  game: Ogg does nothing when asked.

You can play the story as it is. This is the start of a session with
`./lps play examples/if/inform/IQTest.ni`, on 8 December 2026:

```
Donut shop
Vibrantly decorated in donut colors: pink, brown, and cream.
You can see a case here.
Ogg is here.

> open case
You can't open the case: the case is locked.

> get donuts
You can't take the cake donuts: you cannot reach the cake donuts.

> x case
You see nothing special about the case. It is closed and locked.

> og, get donuts
let me see if I understand...
I don't understand that.
```

The ideal transcript that comes with the example in Inform's repository opens with
"Ogg is slumped in the corner with a silver key." and "You can also see a case
(closed) (in which are some cake donuts) here.", answers `open case` with "It seems
to be locked.", and has Ogg unlock the case, open it and pick up the donuts at
`og, get donuts`. The differences come from the missing rules and from the
[differences in meaning](#differences-in-meaning) below. Each refusal of the library
names the condition that caused it ("the case is locked"), which is the integrity
constraint (a sentence of the form `it must not be true that …`) that blocked the
action.

## Try it

On the hosted service, opening an Inform source needs no sign-in (see
[the sign-in](index.md#the-ideas-you-will-meet)). To open a source of your own:

1. Select **File ▸ Open…** and choose the `story.ni` of your project. To open an
   example instead, select **File ▸ Open example from server…** and open the folder
   `if`, then `inform`.
2. Read the comment at the top of the story. It lists the notes, each with its line
   in your source, and the status line counts them ("6 conversion note(s) — see the
   comments at the top").
3. Click **Run** to replay your `Test me with` script as the scenario.
4. Click **Play** to open the play panel, and type commands.
5. Select **View ▸ The original this was converted from** to see your source text
   beside the story.

The story opens in a tab named after the source, in lower case, with `_ni` added:
`IQTest.ni` opens as `iqtest_ni.le`, so that it never takes the name of a story
written by hand from the same source (`iqtest.le`). To open the example above in one
step, follow [this link](https://lps2.logicalcontracts.com/ide?example=if/inform/IQTest.ni).

The editor opens one document, so the companion file with the descriptions is not
written there, and **Play** in the editor prints no room description. On the command
line you have all of it; LPS2 needs `LPS_LE2_LIB`, the folder of a copy of LE2:

```sh
export LPS_LE2_LIB=/path/to/LogicalEnglish2
./lps inform examples/if/inform/IQTest.ni                    # print the story, the companion, and the notes
./lps inform examples/if/inform/IQTest.ni --out build/story  # write iqtest_ni.le and iqtest_ni.lps beside a copy of world.le
./lps run    examples/if/inform/IQTest.ni                    # translate and replay the script
./lps play   examples/if/inform/IQTest.ni                    # translate and play in the terminal
```

A story finds the documents it includes (`world`, `turns`) in its own folder. If you
move a story, copy `world.le` and `turns.le` from `examples/if/` beside it.

## How Inform 7 maps to LPS

The table follows the order in which an Inform source usually builds its world.
"Timeless" means a fact stated once; "initially" means a fluent under
`initially`, which play can change.

| Inform 7 | LPS (Logical English on `world.le`) | Note |
|---|---|---|
| `The Donut Shop is a room.` `X, Y and Z are rooms.` `There is a room called X.` | `donut_shop is a room.` (timeless) | |
| `Ogg is a man in the Donut Shop.` | `ogg is a person.`, and initially `ogg is in donut_shop` | `man`, `woman` and `animal` become `person` |
| `… a transparent closed openable locked lockable container called a case` | `case is a container.` `case is openable.` `case is lockable.` `case is transparent.`; initially `case is closed`, `case is locked` | See [Kinds and properties](#kinds-and-properties) |
| `A box is a kind of container which is closed and openable.` | no sentence of its own: each box becomes a container with the kind's properties | |
| `The donuts are edible.` (a property the library does not have) | the template `*a thing* is edible.` and `cake_donuts is edible.` | No effect until a rule of yours reads it |
| `X is in Y`, `X is on Y`, `In Y is X`, `Y contains X and Z`, `X is here` | initially `X is in Y`, `X is on Y` | What holds something is a container, what supports something a supporter, unless it is a room or already has a kind, as in Inform |
| `X is carried by P`, `P carries X`, `X is worn by P`, `P wears X` | initially `P carries X`, `P wears X` | |
| `The matching key of the case is a silver key.` | `the key of case is silver_key.` | |
| `The Twisty Passage is east of the Twisted Passage.` and its variants | `east from twisted_passage goes to twisty_passage.` | The library makes each connection run both ways, as Inform does |
| `West of the Twisty Passage is nowhere.` | `west from twisty_passage goes nowhere.` | No exit that way, and none inferred from the opposite connection |
| a door: `It is east of the Hall and west of the Study.` | `the oak door leads east from hall to study.` | A door given on one side only leads to a room named `beyond_` and the door's name |
| `"…"` alone after a room or a thing; `The description of X is "…"` | `description(X, "…").` in the companion file | See [Differences in meaning](#differences-in-meaning) |
| `Test me with "open case / get donuts"` | `scenario one is:`, one turn of four cycles for each command | See [The script](#the-script) |
| the player, not placed | initially `player is in` the first room the source declares | |
| rules, `Understand`, tables, scenes, values, new actions and verbs | a note on the line; nothing in the story | See [What is not translated](#what-is-not-translated) |

### Names

An object's name is its words in lower case, joined by underscores, without the
article. A later sentence may name an object by the last words of its name, as
`The donuts are edible.` names `cake_donuts`; the script is read the same way, so
`get donuts` becomes `the command is to take cake_donuts`. Where two names end in the
same words (`silver key`, `brass key`), the short form `key` takes the first one
declared. `It` is the last object declared, and `here` the last room.

### Kinds and properties

LPS2 knows Inform's kinds `room`, `thing`, `container`, `supporter`, `door`,
`person`, `man`, `woman`, `animal`, `device`, `backdrop`, `vehicle` and `region`, in
the singular or the plural, and every kind that the source declares with
`… is a kind of …`. The library has fewer kinds, so `device` and `backdrop` become
plain things and `vehicle` a container. A declared kind becomes the library's kind
it is based on, with its properties (`A sealed box is a kind of box which is not
openable.` gives a closed container that is not openable). Where two properties
contradict each other, the later one wins.

Properties fall into three groups:

- `openable`, `lockable`, `enterable` and `fixed in place` (or `scenery`) are
  timeless facts that the library's actions read.
- `closed` and `locked` are fluents of the library, stated under `initially`, and
  play can change them. `open`, `unlocked`, `portable` and `unopenable` are their
  absence, and give no sentence.
- `edible`, `transparent`, `opaque`, `lit`, `dark`, `wearable`, `male`, `female` and
  `undescribed` get a template of their own and a timeless fact, which a rule of
  yours can read. Any other adjective (`The ball is blue.`) is reported as a
  sentence that matched no assertion form.

Two of Inform's defaults are reproduced: a door is closed and openable unless the
source says it is open, and the player starts in the first room.

### The script

`Test me with "a / b / c"` becomes the scenario, one command for each turn. Turn *k*
observes `the turn begins` and the command in cycles 4*k*−3 to 4*k*−2, and
`the turn ends` in cycles 4*k*−1 to 4*k*, so four cycles are allowed for the
consequences of each command. The commands that the library knows are `look` (`l`),
`inventory` (`i`, `inv`), `wait` (`z`), the directions (`n`, `go north` …),
`examine` (`x`), `take` (`get`), `drop`, `open`, `close`, `enter`, `exit` (`out`,
`leave`), `put X in Y`, `put X on Y`, `unlock X with Y` and `lock X with Y`. Any
other command, including `get all`, a request to a character and a verb your story
adds, becomes a comment, and its turn stays empty. If a rule of yours needs more than
four cycles to settle, raise `the maximum time is`. **Play** uses neither the
scenario nor the maximum time.

### Rules: what you write yourself

Inform's rules have no translation, but they have counterparts in LPS: a *causal law*
(`when … then …`) says which fluents an action starts or ends, an *integrity
constraint* (`it must not be true that …`) forbids a state or an action, a *reactive
rule* (`if … then …`) makes something happen when a condition becomes true, and an
every-turn rule reacts to `the turn ends`. The two `Before someone` rules of IQ Test,
for example, are a plan in the library: a character asked to fetch something opens
what is in the way, and unlocks it first if it carries the key. The engine finds the
steps; the story only asks.

<!-- from: examples/if/world.le lines 611-630 -->
```
a person fetches a thing from a first time to a second time if
    the person can reach the thing at the first time
    and the person takes the thing from the first time to the second time.

a person fetches a thing from a first time to a third time if
    the thing is in a container at the first time
    and the container is closed at the first time
    and the person opens up the container from the first time to a second time
    and the person takes the thing from the second time to the third time.

a person opens up a thing from a first time to a second time if
    it is not the case that the thing is locked at the first time
    and the person opens the thing from the first time to the second time.

a person opens up a thing from a first time to a third time if
    the thing is locked at the first time
    and the key of the thing is a key
    and the person carries the key at the first time
    and the person unlocks the thing with the key from the first time to a second time
    and the person opens the thing from the second time to the third time.
```

What the persuasion rule allows, the finished story says with one reactive rule,
which reacts to a request by starting the plan:

<!-- from: examples/if/iqtest.le lines 59-60 -->
```
if a person is asked to get a thing from a first time to a second time
then the person fetches the thing from the second time to a third time.
```

The finished story, `examples/if/iqtest.le`, also adds the verb `eat` and the giving
of the donuts; the tutorial [LPS for Inform users](../tutorials/inform-users.md)
writes it one sentence at a time. The finished story was written by hand before the
reader existed, and it names things its own way (`shop`, `donuts`); a story that you
finish from a translation keeps the translation's names.

## Differences in meaning

The reader recognises assertions by the words of a sentence, not by Inform's
grammar, and the library is a small part of the Standard Rules. Where the story and
Inform differ, it is for one of these reasons.

**A quoted sentence after a thing.** In Inform, a quoted sentence standing alone
after a room is the room's description, but after a thing it is the thing's initial
appearance (Writing with Inform, §3.11). LPS2 files both as a description, so Ogg's
"Ogg is slumped in the corner …" becomes his description. The player prints only the
description of a room, when it describes the room; it prints neither an initial
appearance nor the description of a thing: `examine` on a thing that has a
description still gives "You see nothing special about …"

**Text substitutions.** Substitutions that stand for a character or a break
(`[bracket]`, `[close bracket]`, `[apostrophe]`, `[']`, `[quotation mark]`,
`[line break]`, `[paragraph break]`, `[no line break]`) are written out, and a single
quote that is not an apostrophe becomes a double quote. Every other substitution
(`[if …]`, `[a list of …]`, `[the noun]`) needs the state of play; LPS2 keeps it as
written and reports the sentence, and the player then prints the brackets. A
description in the companion file is fixed text; words that should follow the state
of play belong to an action, and the companion's `narrate/2` gives the words an
action says (see `examples/if/alice.lps`).

**Properties the library does not use.** `transparent`, `lit` and the like are
stated but change nothing until a rule of yours reads them. The library has no light
and darkness, no plurals and no pronouns, and about a dozen actions.

**Defaults.** Only the two defaults named under
[Kinds and properties](#kinds-and-properties) are reproduced. A container is open
unless the source says closed, which is Inform's default too. A `usually` sentence
(`Food is usually edible.`), which changes a kind's default, is reported and not
read.

**Words that look like a rule.** A sentence that starts with a rule word is
reported as a rule, even when it is an assertion: `To look is a verb` is reported as
a rule, and so is an assertion that starts with `At`, `When` or `To`.

**Sentences that look like assertions.** The other way round, a sentence of a
construct that LPS2 does not know may still match an assertion form, and the story
then gets a wrong fact. Read the timeless facts, the `initially` block and the map of
a new translation before you trust them.

**Short names.** The short form of a name takes the first object whose name ends in
those words. In the test case *TakingInventory*, `Inventory` is an object, but the
script's `inv` becomes `the command is to take inventory`, the library's command and
not the taking of the object.

## What is not translated

A sentence is reported, and contributes nothing to the story, when it starts with
one of these words: `Before`, `Instead`, `After`, `Every turn`, `Check`,
`Carry out`, `Report`, `When`, `At`, `To`, `Definition:`, `Rule for`, a persuasion
rule, `Unsuccessful attempt`, `This is the`, `Understand`, `Table of`, `Use`,
`Include`, `Release along with`, or a heading (`Volume`, `Book`, `Part`, `Chapter`,
`Section`). It is also reported, whatever its first word, when it has one of these
shapes:

- a line that ends in a colon, the preamble of a rule (its body, up to the next
  blank line, is skipped);
- `… rule is (not) listed …`;
- a scene (`… is a scene`, `… begins when …`, `… ends … when …`);
- any other sentence with `when` outside its quotes, since an assertion has no
  condition;
- a new action (`… is an action …`), a verb (`… is a verb`), a property
  (`… can be …`, `… has a …`), a kind of value;
- a value: a sentence whose complement is a number (`The hunger of Ogg is 0.`,
  `The maximum score is 1.`).

Any other sentence that matches no assertion form is reported as
`not translated: no assertion form matched`. LPS2 never writes an approximate
translation, so each note means that the story lacks that sentence. Relations, either/or
properties of a single object (`The player is hungry`), numbers and times reach the
story only through rules you write.

Unlike the translators of other systems, the Inform reader writes no ledger and no
residue blocks (see [the ideas you will meet](index.md#the-ideas-you-will-meet)): its
notes take their place. In the editor the notes are the comment at the top of the
story; on the command line they are printed one to a line with the file and the line,
as in the [small example](#a-small-example). What to do with them is the subject of
[Rules: what you write yourself](#rules-what-you-write-yourself).

## How the translation was checked

The check is `tools/inform_test.sh`, which runs each program in its own process. It
was run on 8 December 2026, on LPS2 at commit `6e7393a` with LE2 at commit
`e1f49ab5`. Inform was not run: what the stories are compared with was read from
the sources by hand, or recorded from stories that were checked against Inform's
ideal transcripts. Those transcripts are the `--I.txt` files of Inform's repository
(commit `5c7ba42` of 24 June 2026, build 6Y13); the transcript of *IQ Test*, for
example, was made by Inform build 6M22.

Each of the 11 programs is translated, and its story is run with its script.
Three things are then checked:

1. The run ends in success: the story compiles, and the engine plays every turn of
   the script.
2. The first state and the timeless facts include every fact read by hand from the
   source's assertions (81 facts over the 11 programs).
3. For three programs, the events of the run, cycle by cycle, are those of the story
   written by hand from the same source, whose own events were checked against
   Inform's ideal transcript (`examples/if/expected/`). These are the programs whose
   rules make no event: *ImplicitConnections* and *NegatedRP* have no rule, and
   *NothingAsTerm* has one every-turn rule that only prints text.

| Program | From | Notes | Facts read by hand | Events compared |
|---|---|---|---|---|
| ImplicitConnections | test case | 0 | 6 | yes, 12 cycles |
| NothingAsTerm | test case | 1 | 5 | yes, 12 cycles |
| NegatedRP | test case | 1 | 11 | yes, 9 cycles |
| NPCGoingTwistily | test case | 1 | 6 | no |
| Regarding | test case | 3 | 5 | no |
| GoingSouthIn | test case | 2 | 4 | no |
| TakingInventory | test case | 2 | 3 | no |
| C9SceneEndSequence | test case | 7 | 4 | no |
| IQTest | documentation example | 6 | 15 | no |
| BostonCream | documentation example | 31 | 17 | no |
| MRE | documentation example | 15 | 5 | no |

All 11 programs pass all three checks that apply to them. "Cycles" counts the cycles
in which at least one event happens. The same script also runs 7 checks of single
sentences, each on a small source of its own: a table and a scene are reported and
add nothing, a sentence with `when` is not an assertion, square brackets are comments
outside quotes and substitutions inside, names and properties are not special to the
sample programs, `nowhere` is no exit and not a room, and a story is not named like a
hand-written one. All 7 pass.

Two limits follow from the method. The comparison is of events, never of the text
that the player prints against the text that Inform prints. And 11 programs are a
small sample: a longer story will use sentences that LPS2 does not know, so expect
`no assertion form matched` notes and read each one.

## The published twins

No story is stored: LPS2 writes it from the source each time. The sources are in
`examples/if/inform/`: eight test cases of Inform (`inform7/Tests/Test Cases/`) and
three examples of its documentation (*IQ Test*, *Boston Cream*, *MRE*), copied from
[Inform's repository](https://github.com/ganelson/inform) with their prose removed.
They are © Graham Nelson 2006–2022, under the Artistic License 2.0
(`examples/if/inform/NOTICE.md`). The library `world.le`, the clock `turns.le` and
the stories finished by hand (`iqtest.le`, `boston_cream.le`, `mre.le`,
`negated_rp.le` and others) are in `examples/if/`, under Apache-2.0 as LPS2. The
reader itself, how it is checked and its history are in
[`src/syntax/README_inform.md`](../../../src/syntax/README_inform.md).

## See also

- Inform: [the Inform website](https://ganelson.github.io/inform-website/),
  [Writing with Inform](https://ganelson.github.io/inform-website/book/WI_1_1.html),
  [The Inform Recipe Book](https://ganelson.github.io/inform-website/book/RB_1_1.html),
  [Inform's source](https://github.com/ganelson/inform).
- [LPS for Inform users](../tutorials/inform-users.md): IQ Test brought across and
  finished, and *Alice* forked at the bottle.
- [Logical English for LPS](../reference/le-for-lps.md), in particular
  [causal laws](../reference/le-for-lps.md#34-when--then---causal-laws),
  [reactive rules](../reference/le-for-lps.md#35-if--then---reactive-rules) and
  [integrity constraints](../reference/le-for-lps.md#37-it-must-not-be-true-that---integrity-constraints).
- [Using the editor](../guide/ide.md): [the layout](../guide/ide.md#the-layout), with
  the play panel, and [the menus](../guide/ide.md#the-menus).
- [Other systems and LPS](index.md), and [the gallery](gallery.md) of all the
  translators.
