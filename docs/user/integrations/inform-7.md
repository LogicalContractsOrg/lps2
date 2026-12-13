# Inform 7 and LPS

*Kind: migration guide · Audience: Inform 7 authors · Status: current (checked 2026-12-12)*

This guide is for authors who write in Inform 7 and want to see what their source
text becomes in LPS, the Logic Production System. We assume that you know Inform
well and explain only the LPS side. LPS2 reads the *assertions* of a source text:
rooms, things, kinds, properties, the map, doors, where everything starts, and the
`Test me with` script. From them it writes an *LPS story*: a document in Logical
English that includes LPS2's library for interactive fiction, and which you can run,
play, ask why something happened, and fork (start a second game from any turn and
compare the two). We call the story that LPS2 writes from your source text the
*translated story*, and a story completed by hand a *finished story*. The rules are
not translated, so a translated story is your world without its game; the list of
what is lost comes first, below. Nothing writes Inform from LPS. The tutorial
[LPS for Inform users](../tutorials/inform-users.md) takes one source text across and
finishes it by hand; this guide is the reference for the translation.

## At a glance

| | |
|---|---|
| Reads | One Inform 7 source text: a `.ni` file, the `story.ni` of a project (the command line also takes `.inform`) |
| Writes | A translated story on the library `examples/if/world.le` and its turn clock `examples/if/turns.le`, with the `Test me with` script as its scenario; on the command line, also a companion file `.lps` that holds the quoted descriptions |
| Not translated | Rules of every rulebook, persuasion, `Understand`, `usually` sentences, tables, scenes, relations, values, new actions and verbs, extensions brought in with `Include`, text substitutions that read the state of play, the placement of backdrops, the difference between a thing's initial appearance and its description. The library has about a dozen actions, and no light, plurals or pronouns. Each sentence that is not translated is reported on its line |
| Needs | Nothing from Inform. The translated story is Logical English, so LE2 (Logical English 2) must be beside LPS2: the hosted service has it |
| Checked against | Facts read by hand from each source text, and Inform's ideal transcripts by way of finished stories (see [How the translation was checked](#how-the-translation-was-checked)) |
| Result | 11 of 11 sources translate, run their script to the end, and start in a state that holds every fact read by hand |
| Sources | 11 programs of Inform's repository in `examples/if/inform/` (Artistic License 2.0); finished stories in `examples/if/` (Apache-2.0) |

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

`./lps inform examples/if/inform/IQTest.ni` prints the translated story, all 45 lines
of it. LPS2 writes it afresh each time it opens the source, so there is no file to
compare this block with:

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

the donut shop is a room.
ogg is a person.
case is a container.
case is openable.
case is lockable.
case is transparent.
the cake donuts is edible.
the key of case is the silver key.

initially the turn is 0
    and case is closed
    and case is in the donut shop
    and case is locked
    and ogg carries the silver key
    and ogg is in the donut shop
    and ogg wears nametag
    and player is in the donut shop
    and the cake donuts is in case.

scenario one is:
    the turn begins from 1 to 2.
    the command is to open case from 1 to 2.
    the turn ends from 3 to 4.
    the turn begins from 5 to 6.
    the command is to take the cake donuts from 5 to 6.
    the turn ends from 7 to 8.
    % not translated: "og, get donuts" is not a command of the library
    % not translated: "og, give me the donuts" is not a command of the library
    % not translated: "eat donuts" is not a command of the library
```

The same command writes the companion file, with the three quoted texts:

```
description('the donut shop', "Vibrantly decorated in donut colors: pink, brown, and cream.").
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

Read against the source text, the translated story shows the following.

- The first line says that the document is Logical English for LPS, and the
  knowledge base is named after the file in words (`iqtest ni`), because Logical
  English names a knowledge base with words, not with an identifier.
- Facts that never change, such as `case is lockable`, are stated once. Facts that
  play can change, such as where things are and whether the case is locked, are
  *fluents* (facts that hold over an interval of time; see the
  [glossary](../reference/glossary.md)), stated after `initially`. A room, a person
  and a container get a sentence that gives their kind; the nametag, the donuts and
  the key are plain things, which need none.
- A name of several words is written as words with the article `the`, as in a
  story written by hand: `the Donut Shop` is `the donut shop`, and `some cake
  donuts` is `the cake donuts`. A name of one word loses its article (`case`).
  A name that contains a word of the library's sentences, such as `in`, `on`, `of`
  or `is`, keeps one word joined by underscores (`large_plate_of_pasta`), so that
  no sentence is read across it. `The donuts are edible.` found `the cake donuts`,
  because a later sentence may use the end of a name.
- `edible` and `transparent` are not in the library, so the translated story
  declares a template (a sentence pattern) for each. They hold, but nothing reads
  them yet.
- The script became `scenario one`, and each command that the library knows became
  one turn. The time in an LPS program is counted in *cycles*, the steps of the
  engine, and `from 1 to 2` means during the first cycle. A turn takes four cycles:
  the command arrives in the first, the action happens in the second, the turn ends
  in the third, and the fourth leaves room for what reacts to the end of the turn.
  `the maximum time is 24` allows four cycles for each of the five commands, and four
  more. The three commands that the library does not know stayed as comments.
- The rules are missing: nobody unlocks anything for the player.

## Try it

You can open a source text in the editor at
[lps2.logicalcontracts.com](https://lps2.logicalcontracts.com/ide), with no sign-in
(see [Other systems and LPS](index.md)). To open one of your own:

1. Select **File ▸ Open…** and choose the `story.ni` of your project. To open an
   example instead, select **File ▸ Open example from server…** and open the folder
   `if`, then `inform`, or follow
   [this link to IQ Test](https://lps2.logicalcontracts.com/ide?example=if/inform/IQTest.ni).
2. Read the comment at the top of the translated story. It lists the notes, each with
   its line in your source text, and the status line counts them ("6 conversion
   note(s) — see the comments at the top").
3. Click **Run** to replay your `Test me with` script as the scenario.
4. Click **Play** to open the play panel, and type commands. The editor opens one
   document and has no companion file, so the play panel prints no description, of a
   room or of anything else; use the command line to see them.
5. Select **View ▸ The original this was converted from** to see your source text
   beside the translated story.

The translated story opens in a tab named after the file, in lower case, with `_ni`
added: `IQTest.ni` opens as `iqtest_ni.le`, so that it never takes the name of a
finished story (`iqtest.le`).

To work on your own computer, clone
[LPS2](https://github.com/LogicalContractsOrg/lps2) and
[LE2](https://github.com/LogicalContractsOrg/LogicalEnglish2), install SWI-Prolog,
and run these commands from the LPS2 folder:

```sh
export LPS_LE2_LIB=/path/to/LogicalEnglish2
./lps inform examples/if/inform/IQTest.ni                    # print the translated story, the companion file and the notes
./lps inform examples/if/inform/IQTest.ni --out build/story  # write iqtest_ni.le and iqtest_ni.lps beside a copy of world.le
./lps run    examples/if/inform/IQTest.ni                    # translate, and replay the script
./lps play   examples/if/inform/IQTest.ni                    # translate, and play in the terminal
```

A translated story finds the documents it includes (`world`, `turns`) in its own folder, so
one that you move needs `world.le` and `turns.le` from `examples/if/` beside it.

### Comparing with Inform

The translated story diverges from Inform at the first turn, because it has no rules.
What can be compared line by line with Inform's ideal transcript is the finished
story `examples/if/iqtest.le`, in which the rules were written by hand. Play it with
`./lps play examples/if/iqtest.le` and type the five commands of the script. The
finished story calls Ogg `ogg`, because `Understand "og" as Ogg` was not carried
across, and its request to give takes the form `give the donuts to me`:

| Command | Inform's ideal transcript | `./lps play examples/if/iqtest.le` |
|---|---|---|
| (opening) | Donut Shop / Vibrantly decorated in donut colors: pink, brown, and cream. / Ogg is slumped in the corner with a silver key. … / You can also see a case (closed) (in which are some cake donuts) here. | Shop / You can see a case here. / Ogg is here. |
| `open case` | It seems to be locked. | You can't open the case: the case is locked. |
| `get donuts` | The case isn't open. | You can't take the donuts: you cannot reach the donuts. |
| `og, get donuts` (`ogg, get donuts`) | Ogg unlocks the case. / Ogg opens the case. / Ogg picks up the cake donuts. | Ogg unlocks the case with the silver key. / Ogg opens the case. / Ogg takes the donuts. |
| `og, give me the donuts` (`ogg, give the donuts to me`) | Ogg gives the cake donuts to you. | Ogg gives the donuts to you. |
| `eat donuts` | You eat the cake donuts. Not bad. | You eat the donuts. |

The events agree, and the wording does not: the narrator (the part of LPS2 that
writes the text of the play panel and of `./lps play`) says each refusal with the
condition that caused it, and the finished story has no descriptions in its
companion file. A refusal comes from an integrity constraint of the library, a
sentence of the form `it must not be true that …` that forbids, here, opening a
locked thing.

## How Inform 7 maps to LPS

The table follows the order in which a source text usually builds its world. In the
second column, "initially" means a fluent stated under `initially`, which play can
change; every other sentence is stated once and never changes.

| Inform 7 | LPS (Logical English on `world.le`) | Note |
|---|---|---|
| `The Donut Shop is a room.` `X, Y and Z are rooms.` `There is a room called X.` | `the donut shop is a room.` | A name of several words is written as words; one with a word of the library's sentences (`in`, `of`, ...) keeps underscores |
| `Ogg is a man in the Donut Shop.` | `ogg is a person.`, and initially `ogg is in the donut shop` | `man`, `woman` and `animal` become `person`, so a man is no longer male unless the source says `male` |
| `… a transparent closed openable locked lockable container called a case` | `case is a container.` `case is openable.` `case is lockable.` `case is transparent.`; initially `case is closed`, `case is locked` | See [Kinds and properties](#kinds-and-properties) |
| `A box is a kind of container which is closed and openable.` | no sentence of its own: each box becomes a container with these properties, which a sentence about one box can change | |
| `A box is usually closed.` | nothing: reported | The usual way to give a kind its defaults is not read |
| `The donuts are edible.` | the template `*a thing* is edible.` and `the cake donuts is edible.` | No effect until a rule of yours reads it |
| `X is in Y`, `X is on Y`, `In Y is X`, `Y contains X and Z`, `X is here` | initially `X is in Y`, `X is on Y` | What holds something becomes a container, what supports something a supporter, unless it is a room or already has a kind |
| `X is carried by P`, `P carries X`, `X is worn by P`, `P wears X` | initially `P carries X`, `P wears X` | |
| `The matching key of the case is a silver key.` | `the key of case is the silver key.` | |
| `Ogg has a number called hunger.` and `The hunger of Ogg is 0.` | the fluent `the hunger of *a thing* is *a number*; 0 by default.` and initially `the hunger of ogg is 0` | A number property of one object. The rules that change it (`increment the hunger of Ogg`) are reported |
| `Definition: Ogg is hungry if the hunger of Ogg is greater than 2.` | the fluent `*a thing* is hungry.` and the rule `ogg is hungry at a time if the hunger of ogg > 2.` | A definition of one object by a comparison of one of its number properties (`greater than`, `less than`, `at least`, `at most`, or equality). Other definitions are reported |
| `The Twisty Passage is east of the Twisted Passage.` and its variants | `east from twisted_passage goes to twisty_passage.` | The library makes each connection run both ways |
| `West of the Twisty Passage is nowhere.` | `west from twisty_passage goes nowhere.` | No exit that way, and none inferred from the opposite connection |
| a door: `It is east of the Hall and west of the Study.` | `the oak door leads east from hall to study.` | |
| a one-sided door: `It is south of Notting Hill. Through it is the Flat Landing.` | `blue_door leads south from notting_hill to flat_landing.` | Passable both ways, unlike Inform. Without `Through it is …`, the far side is a room named `beyond_` and the door's name |
| `The sky is a backdrop. It is everywhere.` | nothing for the sky | A backdrop becomes a plain thing; `everywhere` and a list of rooms are not read |
| `"…"` alone after a room or a thing; `The description of X is "…"` | `description(X, "…").` in the companion file | See [Differences in meaning](#differences-in-meaning) |
| `Test me with "open case / get donuts"` | `scenario one is:`, one turn of four cycles for each command | See [The script](#the-script) |
| the player, not placed | initially `player is in` the first room declared | |
| rules, `Understand`, tables, scenes, values, new actions and verbs, `Include` | a note on the line; nothing in the translated story | See [What is not translated](#what-is-not-translated) |

### Names

An object's name is its words in lower case, joined by underscores, without the
article. A later sentence may name an object by the last words of its name; the
script is read the same way, so `get donuts` becomes
`the command is to take the cake donuts`. The script may also name an object by the
first words of its name when no other object's name starts with them, so
`open mesh` becomes `the command is to open the mesh basket`. Where two names end in the same words
(`silver key`, `brass key`), the short form `key` takes the first one declared.
`It` is the last object declared, and `here` the last room.

### Kinds and properties

LPS2 knows Inform's kinds `room`, `thing`, `container`, `supporter`, `door`,
`person`, `man`, `woman`, `animal`, `device`, `backdrop`, `vehicle` and `region`, in
the singular or the plural, and every kind that the source declares with
`… is a kind of …`. The library has fewer kinds, so `device` and `backdrop` become
plain things and `vehicle` a container. A declared kind becomes the library's kind
it is based on, with the properties given in its declaration (`A sealed box is a
kind of box which is not openable.` gives a closed container that is not openable).
The declared kind is also kept, as a template and a fact of its own
(`*a thing* is a sealed box.`, `secret_box is a sealed box.`), so a rule of yours
can read it.
A later property replaces one it contradicts, whether in the same sentence or in a
sentence about one object (`The jewel box is open.`).

Properties fall into three groups:

- `openable`, `lockable`, `enterable` and `fixed in place` (or `scenery`) are stated
  once, and the library's actions read them.
- `closed` and `locked` are fluents of the library, stated under `initially`, and
  play can change them. `open`, `unlocked`, `portable` and `unopenable` are their
  absence, and give no sentence.
- `edible`, `transparent`, `opaque`, `lit`, `dark`, `wearable`, `male`, `female` and
  `undescribed` get a template of their own, which a rule of yours can read. Any
  other adjective (`The ball is blue.`) is reported as a sentence that matched no
  assertion form.

Of the Standard Rules' defaults, two are reproduced: a door is closed and openable
unless the source says otherwise, and the player starts in the first room. A
container is open unless said closed, as in Inform. The others have no counterpart
in the library, so nothing is lost by leaving them out: a container is not
unopenable by default (the library lets you open a container only if it is
openable), and opacity, light and gender have no effect on any action.

### The script

`Test me with "a / b / c"` becomes the scenario, one command for each turn, four
cycles to a turn. The commands that the library knows are `look` (`l`), `inventory`
(`i`, `inv`), `wait` (`z`), the directions (`n`, `go north` …), `examine` (`x`),
`take` (`get`), `drop`, `open`, `close`, `enter`, `exit` (`out`, `leave`),
`put X in Y`, `put X on Y`, `unlock X with Y` and `lock X with Y`. `unlock X` and
`lock X` without a key use the matching key that the source states for X, as
Inform does. Any other command,
including `get all`, a request to a character and a verb of your own, becomes a
comment, and its turn stays empty. If a rule of yours needs more than four cycles to
settle, raise `the maximum time is`. The play panel uses neither the scenario nor the
maximum time.

### Rules: what you write yourself

Inform's rules have no translation, but they have counterparts in LPS: a *causal law*
(`when … then …`) says which fluents an action starts or ends, an *integrity
constraint* (`it must not be true that …`) forbids a state or an action, a *reactive
rule* (`if … then …`) makes something happen when a condition becomes true, and an
every-turn rule reacts to `the turn ends`. The two `Before someone` rules of IQ Test,
for example, are a plan in the library: a character asked to fetch something opens
what is in the way, and unlocks it first if it carries the key. The engine finds the
steps.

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

In Logical English, `a key` introduces something new of the kind `key`, and `the key`
refers back to it: `the key of the thing is a key` finds the thing's matching key and
names it for the lines that follow. The times work the same way: `a first time`
introduces an instant, and `the first time` is that instant again.

What the persuasion rule allows, the finished story says with one reactive rule,
which answers a request by starting the plan:

<!-- from: examples/if/iqtest.le lines 59-60 -->
```
if a person is asked to get a thing from a first time to a second time
then the person fetches the thing from the second time to a third time.
```

The finished story also adds the verb `eat` and the giving of the donuts; the
tutorial [LPS for Inform users](../tutorials/inform-users.md) writes it one sentence
at a time. It was written before the translator existed and names things its own way
(`shop`, `donuts`); a story that you finish from a translation keeps the
translation's names.

## Differences in meaning

LPS2 recognises an assertion by the words of a sentence, not by Inform's grammar,
and the library is a small part of the Standard Rules. Where a translated story and
Inform differ, the cause is one of the following.

**A quoted sentence after a thing.** After a room, a quoted sentence standing alone
is the room's description; after a thing, Inform makes it the thing's initial
appearance (Writing with Inform, §3.11). LPS2 files both as a description, so Ogg's
"Ogg is slumped in the corner …" becomes his description. The narrator prints only
the description of a room, when it describes the room. It prints no initial
appearance and no description of a thing: `examine` on a thing that has a
description still gives "You see nothing special about …".

**Text substitutions.** Substitutions that stand for a character or a break
(`[bracket]`, `[close bracket]`, `[apostrophe]`, `[']`, `[quotation mark]`,
`[line break]`, `[paragraph break]`, `[no line break]`) are written out, and a single
quote that is not an apostrophe becomes a double quote. Every other substitution
(`[if …]`, `[a list of …]`, `[the noun]`) needs the state of play; LPS2 keeps it as
written and reports the sentence, and the narrator then prints the brackets. A
description in the companion file is fixed text. Words that should follow the state
of play belong to an action, and the companion's `narrate/2` gives the words an
action says (see `examples/if/alice.lps`).

**Words that look like a rule.** A sentence that starts with `At`, `When` or `To` is
reported as a rule even when it is an assertion.

**Sentences that look like assertions.** The other way round, a sentence of a
construct that LPS2 does not know may still match an assertion form, and the
translated story then gets a wrong fact. Read the facts, the `initially` block and
the map of a new translation before you trust them.

**Short names.** The short form of a name takes the first object whose name ends in
those words. In the test case *TakingInventory*, `Inventory` is an object, but the
script's `inv` becomes `the command is to take inventory`, the library's command and
not the taking of the object.

## What is not translated

A sentence is reported, and adds nothing to the translated story, when it starts with
one of these words: `Before`, `Instead`, `After`, `Every turn`, `Check`,
`Carry out`, `Report`, `When`, `At`, `To`, `Definition:` (except a definition by
a number property, above), `Rule for`, a persuasion
rule, `Unsuccessful attempt`, `This is the`, `Understand`, `Table of`, `Use`,
`Include`, `Release along with`, or a heading (`Volume`, `Book`, `Part`, `Chapter`,
`Section`). Headings are only structure, so their notes can be ignored. An `Include`
deserves attention: the extension is not read, so its kinds, properties and objects
are missing, and the sentences of your own that use them are reported or misread.

A sentence is also reported, whatever its first word, when it has one of these shapes:

- a line that ends in a colon, the preamble of a rule (its body, up to the next
  blank line, is skipped);
- `… rule is (not) listed …`;
- a scene (`… is a scene`, `… begins when …`, `… ends … when …`);
- any other sentence with `when` outside its quotes, since an assertion has no
  condition;
- a new action (`… is an action …`), a property (`… can be …`, `… has a …`, except
  `X has a number called …` for an object), a kind of value;
- a value: a sentence whose complement is a number (`The maximum score is 1.`),
  except the value of a number property that an object has.

Any other sentence that matches no assertion form, such as a verb
(`The verb to admire means the admiring relation.`), a `usually` sentence or
`It is everywhere.`, is reported as `not translated: no assertion form matched`.
LPS2 never writes an approximate translation, so each note means that the translated
story lacks that sentence. In the editor the notes are the comment at the top of the
translated story; on the command line they are printed one to a line, with the file
and the line. What to do with them is the subject of
[Rules: what you write yourself](#rules-what-you-write-yourself).

## How the translation was checked

The check is the script `tools/inform_test.sh`, run on 12 December 2026. It does not
run Inform. Each of the 11 sources is translated, and the translated story is run
with its script. Three things are then checked:

1. The run ends in success: the translated story compiles, and the engine plays
   every turn of the script.
2. The first state and the facts that never change include every fact read by hand
   from the source text's assertions (81 facts over the 11 sources).
3. For three sources, the events of the run, cycle by cycle, are those of the
   finished story written from the same source, whose own events were checked against
   Inform's ideal transcript. These are the sources whose rules make no event:
   *ImplicitConnections* and *NegatedRP* have no rule, and *NothingAsTerm* has one
   every-turn rule that only prints text.

The ideal transcripts are the `--I.txt` files of Inform's repository, taken from its
development version (10.2.0 beta, build 6Y13 of 24 June 2026). Each records the
build that made it; *IQ Test*'s says build 6M22, which falls between the releases
6L38 (August 2014) and 6M62 (December 2015).

| Source | From | Notes | Facts read by hand | Events compared |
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
| BostonCream | documentation example | 28 | 17 | no |
| MRE | documentation example | 15 | 5 | no |

All 11 sources pass every check that applies to them. "Cycles" counts the cycles in
which at least one event happens. The same script checks 9 single sentences, each on
a small source text of its own (a number property and its definition, a list with
a serial comma with names by their first words and keys, a table, a scene, a
condition, comments and substitutions, names, `nowhere`, and the name of a
translated story); all 9 pass.

Two limits follow from the method. The comparison is of events, never of the text the
narrator prints against the text Inform prints. And 11 sources are a small sample: a
longer source text will use sentences that LPS2 does not know, so expect
`no assertion form matched` notes and read each one.

## The sources and the finished stories

The sources in `examples/if/inform/` are eight test cases of Inform
(`inform7/Tests/Test Cases/`) and three examples of its documentation (*IQ Test*,
*Boston Cream*, *MRE*), copied from
[Inform's repository](https://github.com/ganelson/inform) with their prose removed.
They are © Graham Nelson 2006–2022, under the Artistic License 2.0
(`examples/if/inform/NOTICE.md`). The library `world.le`, the clock `turns.le` and the
finished stories (`iqtest.le`, `boston_cream.le`, `mre.le`, `negated_rp.le` and
others) are in `examples/if/`, under Apache-2.0 as LPS2. The translator, how it is
checked and its history are in
[`src/syntax/README_inform.md`](https://github.com/LogicalContractsOrg/lps2/blob/main/src/syntax/README_inform.md).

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
