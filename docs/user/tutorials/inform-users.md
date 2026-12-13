# LPS for Inform users

*Kind: tutorial · Audience: Inform 7 authors · Status: current (checked 2026-12-08)*

This guide is for you if you write interactive fiction in Inform 7. It shows what LPS
(Logic Production System) does with such a story: which part of Inform corresponds to
which part of LPS, where the examples are and how to run them, where the two systems
differ in what they can do, and what the current limits are. Two worked examples give
most of the details: Inform's own *IQ Test* recipe, and *Alice's Adventures in
Wonderland* forked at the bottle. The script `tools/doc_shots.cjs` made the pictures
from the running system.

Two cautions apply to the comparison. Inform 7 is a mature system, with a large
standard library, a body of published work, and a parser refined over decades, and
this guide compares it with a small library on top of a general rule engine. The
statements below are about how each system works, not about how much each covers; §8
lists what is missing.

The second caution is about the tests. They compare the stories with Inform's
transcripts as sequences of events, not as printed text, so "the story replays" means
that the same actions occur at the same turns, not that the output has the same
words.

`docs/project/plans/InformPlan.md` gives the reasons for the design, including why LPS
is an engine for interactive fiction rather than a translator into or out of Inform.
This document shows how to use it.

## 1. The two systems in one table

| | Inform 7 | LPS with Logical English |
|---|---|---|
| A story is | assertions that make a world, plus rules in approximately 340 rulebooks | a Logical English document that includes a library and adds its world and its rules |
| The world | kinds, objects, properties and relations, compiled to predicate calculus (a form of logic) | facts, which do not change with time, and fluents, which change with time. English templates state them |
| State change | `now the door is open`, which removes the old state | causal laws: `when X opens Y then it is not the case that Y is closed`. The engine solves the frame problem (what stays the same after an action) |
| Time | turns, a clock, `in four turns from now`, counters for the past | cycles that are explicit, with the full history kept. The turn is an optional layer (`turns.le`): a group of cycles. Every-turn rules and scheduled events use the turn |
| Preconditions | `Check` rules, each with a message | constraints of the form `it must not be true that …`. The refusal message comes from the constraint |
| Exceptions | `Instead`, `Before`, `After`, in an order that four sorting laws give | each rule fires. A constraint, not an order of precedence, settles a conflict |
| Characters | `every turn` rules and `try the person asked …` | reactive rules as goals that stay. A plan is a composite event that the engine expands |
| The parser | `Understand` lines and a kit | the command templates of the story are the grammar. Short forms (`x`, `i`, `n`) are part of the system |
| Output | `say` with substitutions, `report` rules | the system writes actions through their templates, or through a `narrate/2` clause in a companion file |
| Debugging | `actions`, `rules`, `scenes` commands | `why` and `why not` on each line of the transcript; a timeline; a state-transition diagram |
| What-if | UNDO | fork a game and compare the two games (diff) |

The largest difference for how you write a story is this: **a command is a `try`,
not an obligation.** In LPS, the part of a reactive rule after `then` is a goal that
the engine must satisfy, and if it cannot, the run stops. So
`the command is to open X` becomes `player tries to open X`, a composite event (an
event defined by other events) with two clauses: the action, and a refusal. When a
precondition refuses the action, the engine uses the refusal.

The refusal carries the constraint that failed, and the narrator reports that
constraint to the player. The library gives the pair of clauses for each standard
command; a story must give the pair for each command that it adds (§4).

## 2. What each Inform construct becomes

| You write in Inform | You write in Logical English |
|---|---|
| `The Kitchen is a room.` | `kitchen is a room.` |
| `The oak door is a locked door. It is east of the Hall and west of the Study.` | `the oak door is a door.` `the oak door leads east from hall to study.` and, in `initially`, `the oak door is closed and the oak door is locked` |
| `Ogg is a man in the Donut Shop.` | `ogg is a person.` and `initially ogg is in the donut shop` |
| `The case contains some cake donuts.` | `initially donuts is in case` |
| `The matching key of the case is a silver key.` | `the key of case is the silver key.` |
| `Carry out eating: now the player is replete.` | `when a person eats a thing then it is not the case that the person is hungry.` |
| `Check eating something when the player is not hungry: say "…"` | `it must not be true that a person eats a thing from a first time to a second time and it is not the case that the person is hungry at the first time.` You do not write a message. The narrator makes one from the constraint (§4) |
| `Every turn when the player is hungry: say "…"` | `if the turn ends from a first time to a second time and player is hungry at the second time then player complains from the second time to a third time.` |
| `Hunger resumes in the satisfaction period of the noun from now.` | a fluent that names the turn when the event must occur, and a rule on `the turn ends` that fires when `the turn is` that number |
| `Starting ends roundly when the player carries the ball.` | `if starting is playing at a time and player carries ball at the time then terminate starting is playing … and initiate starting has ended roundly …` |
| `Before someone taking something in a closed container: try the person asked opening the container.` | a composite event: `a person fetches a thing … if the thing is in a container … and the person opens up the container … and the person takes the thing …`. The library gives this composite event |
| `Understand "photograph [someone]" as photographing.` | declare the event `the command is to photograph *a person*`. The template is the grammar |
| `say "Taken."` | nothing, or `narrate(take(player, X), "Taken.")` in the companion file |
| `Test me with "n / s / e / w".` | a `scenario` of `the command is to go north from 1 to 2.` lines, or play the story |

Logical English has two conventions that Inform does not have:

- One condition on each line, with `and` first. Logical English reads two conditions
  on one line as one sentence, an error that people who come from Inform often make.
- A name is a word, or a phrase that starts with `the`: `hall`, `bottle`,
  `the oak door`, `the silver key`. Logical English reads `the oak door` as the name
  of one specific thing, unless an earlier part of the same sentence introduced
  `an oak door`. The player types `door` or `key`, and the narrator prints the name as
  you wrote it.

## 3. Where the examples are, and how to run them

All the examples are in `examples/if/`:

| file | what |
|---|---|
| `world.le` | the library: a subset of the physical world model of Inform, approximately twelve actions with preconditions and effects, scenes, and a fetch plan |
| `turns.le` | the clock: `the turn begins`, `the turn ends`, `the turn is N`. A story can include this layer or not |
| `implicit_connections.le`, `nothing_as_term.le`, `negated_rp.le`, `npc_going.le`, `regarding.le`, `scene.le` | six of the test cases of Inform, each with its `Test me with` script |
| `iqtest.le`, `boston_cream.le`, `mre.le` | three examples from the Recipe Book: characters that try to reach goals, and future events |
| `doors.le` | a door, written by hand from *Writing with Inform* §3.12 |
| `alice.le`, `alice.lps`, `alice_garden.le` | Alice, chapters I and II, and the path that the Alice of the book does not take |
| `alice_pure_lps.le` | Alice without the clock: the same states from causal rules only (§6b) |
| `inform/*.ni` | eleven Inform sources, word for word, for the front end of §5 (the part that reads Inform sources) |
| `expected/` | the event sequences that the tests compare with the stories. The sequences come from the ideal transcripts of Inform |

You need LE2, the compiler for Logical English, in a folder next to the one that
contains LPS2. Each command below assumes `LPS_LE2_LIB=/LogicalEnglish2`.

```sh
./lps play examples/if/iqtest.le           # play it on the terminal: type; `why`; `fork`; `diff`; `quit`
./lps run  examples/if/iqtest.le           # replay its Test-me script and print the trace
./lps ide                                  # then open the story in the browser and press Play
```

The tests:

```sh
./myswipl.sh -q -g "consult('tools/if_test.pl')"   -g "if_test:main"   -t halt   # 13 stories: each replay's event sequence against the one read from Inform's transcript
./myswipl.sh -q -g "consult('tools/play_test.pl')" -g "play_test:main" -t halt   # 18 things a player does
tools/inform_test.sh                                                              # 11 Inform sources translate and run
```

In the IDE (integrated development environment: the editor and the panels around
it), **File ▸ Open example** shows the stories under *interactive fiction* and
*Inform 7*. To play a story:

1. Open a story.
2. Click **Play** in the top bar.
3. Type a command.

**What to type.** The verbs are the command templates of the story. The library
gives these commands: `look`, `examine X`, `inventory`, `wait`, `take X`, `drop X`,
`put X in Y`, `put X on Y`, `open X`, `close X`, `lock X with Y`, `unlock X with Y`,
`go north` or `n`, `enter X`, `exit`. You can also type an order to a character
(`og, get donuts`), and each command that the story declares, for example `drink`,
`eat` and `wave` in Alice.

**Commands** in the panel, or `commands` on the terminal, lists the commands that can
succeed from the current state, in the words that the player types. Click a command,
and the game runs it. The list comes from the story's constraints, so it changes with
the situation as much as they do. For example, in the hall, the list contains
`take the golden key` while Alice has her usual size, and
`unlock the small door with the golden key` only when she carries the key and is
small.

The Standard Rules of Inform have nothing equivalent, because an action's check rules
run only when the action occurs, so an author would have to write such a list for
each story. In LPS the list costs little: the game tries the story's preconditions
against the state for each command. Only an order to a character is tried on a copy
of the game, because a character's plan has more than one step. Tick **each turn**,
next to Commands, and the game makes the list again after each turn.

The panel can send a line that the parser does not understand to a language model.
To allow it:

1. Select **Misc ▸ API keys**.
2. Set an API key, the password that identifies you to the model's service.

The panel then sends the model the line and the list of commands that the story can
accept. The model selects one command (*I take that as: go west*), or none (*I really
don't understand that*).

The parser itself stays deterministic: the same line always gives the same result.
The model only chooses among the parser's sentences, and its choice can be wrong, as
any guess of this kind can be.

**The panes follow the game.** After each turn, the Timeline, Changes and Automaton
panes and the 2D and 3D panes show the game up to that point, and the slider moves
forward and back through it. The transcript records the turns: each line that you
typed shows its turn number and the cycles of that turn. Click a cycle in the
Timeline, and the transcript marks the turn that contains it. Click the line of a
turn, and the panes go to the end of that turn. Click a thing in the 2D or 3D
picture, and the transcript marks the turn in which that thing last changed, as of
the slider's cycle. The panel also shows which fluents changed.

**A note about `; known as`.** This mark appears after some templates in the stories
below (`*a person* eats *a thing*; known as eat`). It is not a synonym (Logical
English has `; synonym` for synonyms): it sets the template's Prolog name, `eat/2`
here. Without the mark, LE2 makes the name from the words (`eats/2`, or
`the_command_is_to_eat/1` for a command).

The mark is optional: without it, a story plays, its Commands list works, and the
system explains its refusals. The mark is necessary where something outside the
English uses the predicate's name, such as a companion `.lps` file of narration and
pictures (`alice.lps` uses terms such as `take(player, 'the golden key')`), or the
labels on the Timeline and the Automaton, which show the Prolog name.

The commands of a story, its `tries to` composites and its refusals do not need the
mark, because the player's refusal is connected to the refused action through the
composite event, not through the name. The library declares a name for everything it
defines, so a story inherits those names and writes `; known as` only for its own
verbs.

## 4. Worked example: Inform's *IQ Test*

The *IQ Test* of the Recipe Book introduces Ogg, "a person who will unlock and open a
container when the player tells him to get something inside". This is the Inform
source:

```
The Donut Shop is a room. Ogg is a man in the Donut Shop.
The Donut Shop contains a transparent closed openable locked lockable container
called a case. The case contains some cake donuts. The donuts are edible.
The matching key of the case is a silver key. The silver key is carried by Ogg.

A persuasion rule for asking someone to try doing something: persuasion succeeds.

Before someone opening a locked thing (called the sealed chest):
    if the person asked is carrying the matching key of the sealed chest,
        try the person asked unlocking the sealed chest with the matching key;
    if the sealed chest is locked, stop the action.

Before someone taking something which is in a closed container (called the shut chest):
    try the person asked opening the shut chest;
    if the shut chest is closed, stop the action.

Test me with "open case / get donuts / og, get donuts / og, give me the donuts / eat donuts".
```

The same story is in `examples/if/iqtest.le`, where the world is seven facts and an
initial state. The two `Before someone` rules have no equivalent in the story, because
the library's fetch plan covers the same case. The story includes the library and the
clock (a story can omit the clock layer, §6b):

<!-- from: examples/if/iqtest.le lines 11-74 -->
```
the knowledge base iq test includes these resources: world, turns.

the events are:
    the command is to eat *a thing*.
    *a person* tries to eat *a thing*.
    *a person* is asked to get *a thing*.
    *a person* is asked to give *a thing* to *a second person*.

the actions are:
    *a person* gives *a thing* to *a second person*.
    *a person* eats *a thing*.
    *a person* cannot eat *a thing*.

the templates are:
    *a thing* is edible.

the knowledge base iq test includes:

shop is a room.
ogg is a person.
case is a container.
case is openable.
case is lockable.
the key of case is the silver key.
donuts is edible.

initially the turn is 0
    and player is in shop
    and ogg is in shop
    and case is in shop
    and case is closed
    and case is locked
    and donuts is in case
    and ogg carries the silver key.

when a person gives a thing to a second person
then it is not the case that the person carries the thing.

when a person gives a thing to a second person
then the second person carries the thing.

when a person eats a thing
then it is not the case that the person carries the thing.

it must not be true that
    a person eats a thing from a first time to a second time
    and it is not the case that the person carries the thing at the first time.

if a person is asked to get a thing from a first time to a second time
then the person fetches the thing from the second time to a third time.

if a person is asked to give a thing to a second person from a first time to a second time
    and the person carries the thing at the second time
then the person gives the thing to the second person from the second time to a third time.

% a story's own command is a try too, or a refusal ends the run
if the command is to eat a thing from a first time to a second time
then player tries to eat the thing from the second time to a third time.

a person tries to eat a thing from a first time to a second time if
    the person eats the thing from the first time to the second time.

a person tries to eat a thing from a first time to a second time if
    the person cannot eat the thing from the first time to the second time.
```

The last three rules are the `try` pattern of §1, which the story writes for the one
command that the library lacks. The library gives the rest: opening, taking, orders,
and the plan that Ogg follows.

This is the result when you play the story with Inform's test script:

```
> open case
You can't open the case: the case is locked.
> get donuts
You can't take the donuts: you cannot reach the donuts.
> og, get donuts
Ogg unlocks the case with the silver key.
Ogg opens the case.
Ogg takes the donuts.
> og, give donuts to me
Ogg gives the donuts to you.
> eat donuts
You eat the donuts.
```

Neither the story nor the library writes the two refusal messages. When the
constraint refuses `open`, the engine uses the refusal, and the narrator asks the
engine *why not*. The denial names `the case is locked`, and that phrase becomes the
message. The words are general; if a story must have a specific sentence, it gives
that sentence in the companion file (§6 has an example).

Ogg's three actions come from the library's fetch plan, which the engine expands. The
case is closed, so Ogg must open it; it is locked, so he must unlock it first; and he
carries the key, so he can. **Why?** asks the engine about the last turn:

![IQ Test in the Play panel](../images/guide-iqtest-play.png)

The answer names the rule, the composite event that the engine was resolving, and
the sentence of the story that the rule came from. Right-click a thing in the
Timeline or in the Changes pane to ask the same question about a scripted run.

**Ask on the terminal.** `./lps explain` asks the same questions about the story's
scripted run, without playing it. This command asks about the refused `open` at the
first turn:

```sh
./lps explain examples/if/iqtest.le --ask "why_not(happened(open(player, case)), 3)"
```
```
[blocked_by_denial]
open(player,case) did not occur at cycle 3
  a denial blocked open(player,case) — false [happens(open(player,case),2,3),holds(locked(case),2)]
```

The answer is the library's constraint, with the fluent that made it true: the case
was locked at cycle 2. The refusal message comes from that constraint. This command
asks about the refused `get donuts` at the second turn:

```sh
./lps explain examples/if/iqtest.le --ask "why_not(happened(take(player, donuts)), 7)"
```
```
[blocked_by_denial]
take(player,donuts) did not occur at cycle 7
  a denial blocked take(player,donuts) — false [happens(take(player,donuts),6,7),holds(not(reachable(player,donuts)),6)]
```

`reachable` is one of the library's intensional fluents, which rules calculate from
other fluents. The donuts are in a closed case, so nothing in the room can reach
them. This command asks why Ogg unlocked the case at the third turn, although nobody
told him to:

```sh
./lps explain examples/if/iqtest.le --ask "why(happened(unlock(ogg, case, 'the silver key')), 11)"
```
```
[happened]
unlock(ogg,case,'the silver key') occurred from cycle 10 to 11 — committed while resolving goals in the previous cycle
  while resolving the composite event open_up(ogg,case) — from 10 to 12
  while resolving the composite event fetch(ogg,donuts) — from 10 to 13
  from the goal created by a reactive rule (goal 7) — consequent [happens(fetch(ogg,donuts),10,A)]
    rule at src(examples/if/iqtest.le,59,0,le) — if [happens(is_asked_to_get(_1498398,_1498400),_1498392,_1498394)] then ...
```

Read the answer from the bottom up. The order to get the donuts made a goal. `fetch`
is the library's plan to get a thing, `open_up` opens a locked case, and unlocking
the case is the first step of `open_up`. The line number points to this sentence of
the story:
`if a person is asked to get a thing … then the person fetches the thing …`.
In Inform, the nearest equivalent is to read the `Before someone` rules and run
`rules on`, which shows the rules that fired but does not connect them to the goal
that caused them.

## 5. Bringing an Inform source across

`./lps inform` reads an Inform 7 source and writes the Logical English story that its
*assertions* make. It does not translate the source's *rules*, nor approximate them:
it reports each rule, sentence by sentence, as a diagnostic, a message that says what
it could not translate.

```sh
./lps inform examples/if/inform/IQTest.ni                    # print the story
./lps inform examples/if/inform/IQTest.ni --out build/story  # write it beside a copy of the library
./lps play   examples/if/inform/NegatedRP.ni                 # or play the source directly
```

In the IDE, the same thing happens when you open a `.ni` file, with
**File ▸ Open example from server…**, or from your computer with **File ▸ Open…**:

![An Inform source, opened as a story](../images/guide-inform-import.png)

The room, Ogg, the case with its properties and its key, the donuts, the initial
positions, and the first two commands of the test script went into the story. The
comments at the bottom and the diagnostics list what did not:

- `og, get donuts`, because the library has no such command.
- `eat donuts`, because the story must add this verb.
- The two `Before someone` rules.
- The persuasion rule.
- The block-giving rule, which the source does not list.

The imported story is a world without rules. Before it can play, you must add by
hand the eleven lines of §4 that say what `og, get donuts` means.

The front end reads these constructs:

- Rooms.
- Kinds (built-in kinds, or kinds declared with `is a kind of`).
- Properties.
- `contains`, `in`/`on`, `here` and `carried by`.
- The map in its various phrasings, including `West of the Passage is nowhere`
  (no path in that direction).
- Doors with two sides.
- Matching keys.
- Descriptions.
- `Test me with`.

The front end applies Inform's defaults: a door is closed unless the source says
otherwise, the player starts in the first room, a connection goes both ways unless
the other direction is `nowhere`, and `It` is the last thing that the source
declared.

The front end does not read scenes, conditions (`… when …`), tables, or properties
and values; it reports them. It keeps the text substitutions in a description
(`[if …]`, `[a list of …]`) as they are, and reports them, because only the story's
rules can work out what they must say.

The converted story has its source's name with `_ni` added (`iqtest_ni.le`), so it
never has the same name as the hand-written `iqtest.le`. `tools/inform_test.sh` puts
eleven Inform programs through the front end and compares each with its initial
state, which a person read by hand from that program; it also compares the programs
that have no rules of their own with the transcripts. Eleven programs are a small
sample of Inform's assertion syntax, and sources outside that sample will use
phrasings that the front end does not know.

## 6. Worked example: Alice, forked at the bottle

`examples/if/alice.le` contains chapters I and II:

- the riverbank and the rabbit hole;
- the hall of doors, with the golden key on the glass table, and the garden behind a
  door fifteen inches high;
- a size with three values;
- a pool of tears that starts to exist during the story;
- the White Rabbit on a route, with a return for the fan;
- two chapters as scenes.

Carroll's words are in `alice.lps`, the companion file.

Three constructions in the story are worth a look.

**A character with a route.** The Rabbit's timetable is four facts and one rule:

```
the rabbit runs from offstage to riverbank.
the rabbit runs from riverbank to the rabbit hole.
the rabbit runs from the rabbit hole to hall.
the rabbit runs from hall to garden.

if the turn ends from a first time to a second time
    and the white rabbit is in a room at the second time
    and the rabbit runs from the room to a second room
then the white rabbit runs from the room to the second room from the second time to a third time.
```

The Rabbit appears when it runs from `offstage` to the riverbank, as Inform does with
`now the White Rabbit is in the Hall`, so a character who is not yet in the story
needed no new construct.

**A room that starts to exist.** A room is reachable only when a fluent is true:

```
down from hall leads to the pool of tears at a time if
    the pool of tears exists at the time.
```

This sentence is a clause that the story adds to the library's `leads` fluent: the
map is a fluent like any other, and a story can add clauses to it.

**A constraint instead of an `Instead`.** The door is fifteen inches high:

```
it must not be true that
    a person goes south from a first time to a second time
    and the person is in hall at the first time
    and it is not the case that the size of the person is small at the first time.
```

Inform writes `Instead of going south in the Hall when the player is not small:
say "…"`. Here there is no message and no precedence: the constraint refuses the
action, the narrator says why, and the same constraint applies to the Rabbit. The
drawback is that the narrator chooses the words of the refusal, unless the companion
file gives a sentence.

Forking has no direct equivalent in Inform, where UNDO cancels one turn. Here, two
games start from a common turn and go in different directions, and you can compare
them:

1. Play until Alice is in the hall.
2. Select **Fork this game…**, the last item of the games picker.
3. In the fork, take the key first.
4. Drink.
5. Unlock the door.
6. Open the door.
7. Go south.

This is the path that the Alice of the book does not take. **Diff** shows, in the
story's words, what occurred in this game and not in the other:

![Alice forked at the bottle](../images/guide-alice-fork.png)

A session is a term that never changes once the system has made it, so a fork copies
a reference to the session, not the state itself. The two games then diverge as you
type different commands into each. In the original game, type `drink bottle` and then
`take key`: the reply is *You cannot possibly reach it: the key is on the table, far
above your head*, Carroll's sentence from the companion file, in place of the line
that the narrator would otherwise make.

Click **Run** to run the story's scenario. The panes then show the run, not the
prose, and the Timeline shows the scenario's path, fluent by fluent and turn by turn:

![Alice on the timeline](../images/guide-alice-timeline.png)

The state-transition diagram corresponds to what Inform's Scenes index calls "the map
of time", except that the editor makes it from the run, not from the declarations:

![Alice as a state-transition diagram](../images/guide-alice-automaton.png)

## 6a. Seeing the world, in two dimensions and three

An LPS program can say how to draw its state. `display/2` gives a flat,
two-dimensional picture, and `display3d/2` a three-dimensional scene, which the
three.js library draws. The IDE's 2D and 3D panes then show the run again as a
picture, and the cycle slider moves forward and back through it. Right-click a thing
in the picture to ask why it is there. Inform has no equivalent, because its world is
prose.

You can write the clauses by hand, or let a language model make them: the assistant's
**Animate in 2D** and **Animate in 3D** buttons ask a model for the clauses, from the
program's declarations and initial state, and then offer to put the result in the
companion file. The drawings below were made that way, through LPS2's connection to
language models, by `openai/gpt-oss-120b` on Groq. A person checked the result by
running the story and counting the drawn things, and the clauses then went into
`alice.lps` and `iqtest.lps`, with a header that names their source.

**A caution.** A drawing from a model is neither repeatable nor authoritative: ask
again, and you get another layout, other colours, and other choices of what to draw.
The IQ Test drawing below puts the case outside the shop, which is the model's
geometry, not anything the story says. It stays here because it shows the story well
enough.

The logic does not change: `display/2` reads the state and never changes it, and the
tests against Inform's transcripts do not look at the pictures. You can edit the
clauses by hand, or ask for them again.

Alice at cycle 40 of the path of the book: she is small and in the hall, the key is
on the table where she cannot reach it, and the Rabbit is in the garden:

![Alice, drawn in 2D](../images/guide-alice-2d.png)

The same cycle in three dimensions: the rooms are slabs, each thing stands on the
slab of the room that contains it, and a line shows `carries`:

![Alice, drawn in 3D](../images/guide-alice-3d.png)

The IQ Test at cycle 12, just after Ogg unlocked and opened the case on the player's
order:

![The IQ Test, drawn in 2D](../images/guide-iqtest-2d.png)

![The IQ Test, drawn in 3D](../images/guide-iqtest-3d.png)

The system redraws the pictures from the clauses in the companion files each time; a
model asked again would write other clauses. `docs/user/guide/ide.md` describes what
the panes can do, and `docs/user/reference/lps.md` §18 and §18a what the clauses can
say.

## 6b. The same story without turns

`examples/if/alice_pure_lps.le` is Alice without the clock. It includes `world` but
not `turns`, so nothing in it can mention a turn, and the program that runs it adds
no turn markers. In alice.le, three rules depend on `the turn ends`; here each is
written in terms of what caused it. For example, the Rabbit runs on when Alice gets to
the room that the Rabbit is in:

```
if the white rabbit is in a room at a time
    and player is in the room at the time
    and the rabbit runs from the room to a second room
then the white rabbit runs from the room to the second room from the time to a second time.
```

A huge Alice in the hall cries, because she is huge and in the hall; a small Alice in
a room with a pool falls into it. The trace test records the same fluent transitions
as alice.le, in the same order, and the story plays to the same end.

The pace is different: the Rabbit's first two runs occur before the first prompt, and
all the effects of the cake occur together. The companion file is alice.lps itself,
whose words are attached to actions, never to a turn.

The comparison shows where the turn is necessary. A story's logic does not need it:
everything that Alice schedules by the turn can be written in terms of what causes it.
A scripted replay needs the turn, because it must know where the effects of one
command stop (the pure story's scenario leaves gaps between its commands), and so do
rules that count commands, such as Inform's `every turn` and
`in three turns from now`. A story that has neither includes only the library.

## 7. Where the two systems differ in capability

LPS has these capabilities, and Inform does not have them:

- Explanations: `why` on the terminal, **Why?** in the panel, `./lps explain` on a
  scripted run, or a right-click in a pane. The answer names the rule, the composite
  event and the sentence. `why not` explains what did not occur: which constraint
  refused the action, and which fluent made that constraint true (§4). Inform's
  `rules on` shows the rules as they fire, but does not connect them to goals.
- Pictures: a flat picture and a three-dimensional scene of the state, which you can
  step through cycle by cycle, with clauses written by hand or by a model (§6a).
- A list of what can succeed now, from the story's constraints, and for orders to
  characters from a trial of the order on a copy of the game (§3).
- Refusal messages from constraints. A `Check` message in an Inform story is a
  sentence that a person wrote; here the default message is the constraint itself, in
  words, and a story that needs specific words writes them in the companion file.
- Forking: what-if at any turn, with a comparison (diff) (§6).
- Time as data. The engine keeps the full history, so `at the first time` in a rule is
  a question about that history, not a counter, and a scheduled event is a fact about
  a future turn. A story can also work without the turn layer (§6b).
- Plans. A character's goal is a composite event, and the engine finds the steps.
  Ogg's fetch plan is in the library; for your own characters, you write sentences
  that say what they want.
- The same file, scripted and played. A `scenario` is a `Test me with`: the test
  replays each story against Inform's transcripts, and a player plays the same file.
- A live session. A story is a program that waits for events, the same idea as a
  thermostat or a Minecraft bot in LPS, and the Play panel is one of the things that
  can talk to such a program.

Inform has these capabilities, and LPS does not have them at this time:

- The Standard Rules. Inform has about 340 rulebooks; the LPS library has about
  twelve actions. Light and darkness, the contents of containers in `look`, plurals,
  pronouns, supporters and containers with all their properties, and much else are
  missing (§8).
- The parser: `Understand` lines, synonyms, disambiguation and the kit. The LPS parser
  matches the words of a name against the command templates, and cannot give a noun a
  synonym (§8).
- Extensions and a body of work. LPS has nothing like Inform's extension library and
  its published stories; the examples here are the eleven test programs and Alice.
- Distribution. An Inform story compiles to a file that runs in any Z-machine or Glulx
  interpreter. To play a story here, you need the LPS system itself, and LE2 for
  Logical English sources.
- Rules from Inform sources. The front end translates only assertions (§5), so you
  must rewrite each `Before`, `Instead`, `Check` and `Every turn` rule by hand.

## 8. Current limitations

- **One condition on each line** (§2). People often get this wrong.
- **Your own commands need the `try` pair.** A story that declares
  `the command is to eat *a thing*` must also give the two clauses of
  `player tries to eat the thing` (§4). If it does not, the first refused `eat`
  stops the run.
- **A property change needs two laws.** `becomes` works for
  `the reward is *an amount*`; for `the size of *a person* is *a size*`, terminate the
  old value and initiate the new one.
- **No `Understand` synonyms for nouns.** The parser finds `door` for `the oak door`
  and `og` for `ogg` from the words of the name, but not a name that has no word in
  common with what the player typed.
- **No list of contents in `look`** beyond the things directly in the room, no light
  and darkness, no plurals and no pronouns. The library is a small subset of the
  Standard Rules, by design; `docs/project/plans/InformPlan.md` §7b lists what it
  contains.
- **Exits show in both directions.** A stated connection goes both ways, as in
  Inform. A story can close the other direction with
  `west from the passage goes nowhere.` (`West of the Passage is nowhere` in
  Inform). Some stories use a constraint to stop the return path (Alice cannot climb
  back up); such a story still shows `up` as an exit.
- **Do not give an action the name of a predicate that Prolog already has.** That is
  why the library says `closes … ; known as shut`.
- **You must write the rules of an imported Inform story.** The front end does not
  translate what it reports as diagnostics (§5).
- **The transcript tests compare events, not text** (see the opening of this guide).


## 9. Where to go next

- `examples/if/DETAILS.md`: each story, how the system drives it, and the
  conventions.
- `docs/project/plans/InformPlan.md`: the evaluation, the plan, and the results of
  each phase, with the numbers.
- `docs/user/guide/ide.md`: the Play panel and the other parts of the editor.
- `docs/user/tutorials/lps-tutorial.md` and `docs/user/reference/le-for-lps.md`: the
  language, and Logical English for that language, construct by construct.
