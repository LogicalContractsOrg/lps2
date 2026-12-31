# Introducing LPS2

*Kind: overview · Audience: newcomers, with or without a background in programming · Status: current (checked 2026-12-08)*

LPS (Logic Production System) is a language that describes how the world changes
over time and what an agent (a person, a program or a machine that acts) must do
about those changes. LPS2 is a new version of the system that runs LPS programs,
to which several parts were later added:

- a planner, which finds a sequence of actions without help;
- explanations of why an event happened;
- an editor, which runs in a web browser and shows a drawing of a program while the
  program runs;
- an assistant that uses a language model (a program that answers questions in
  ordinary English);
- ways to write programs in English and in the languages of several other systems.

This document is a tour of what LPS2 does, shown while it runs. How the software is
built is the subject of a companion document,
[LPS2 in detail](introducing-lps2-technical.md), written for programmers and for
readers who know the original LPS system; each section of this tour that has more in
the companion says where.

[Learning LPS](../tutorials/lps-tutorial.md) teaches the language step by step, the
[language reference](../reference/lps.md) describes each of its constructs, and the
[glossary](../reference/glossary.md) defines each term that this document uses.

Every picture here was taken from the system running in a browser, and every number
comes from a measurement. Where a part does not work, the tour says so.

---

## Contents

**Part one — what it is**
1. [The short version](#1-the-short-version)
2. [What LPS is](#2-what-lps-is)
3. [Why a new version](#3-why-a-new-version)
4. [How we know it behaves like the original](#4-how-we-know-it-behaves-like-the-original)

**Part two — what is new**
5. [Planning](#5-planning)
6. [Explanations](#6-explanations)
7. [The state-transition diagram](#7-the-state-transition-diagram)
8. [Asking what would have happened](#8-asking-what-would-have-happened)
9. [Sessions that do not stop](#9-sessions-that-do-not-stop)

**Part three — the ways of using it**
10. [The editor](#10-the-editor)
11. [Animation, in two dimensions and three](#11-animation-in-two-dimensions-and-three)
12. [The assistant](#12-the-assistant)
13. [The command line](#13-the-command-line)
14. [In a browser, with no server](#14-in-a-browser-with-no-server)

**Part four — other languages, in and out**
15. [Logical English](#15-logical-english)
16. [PDDL](#16-pddl)
17. [Drools](#17-drools)
18. [Kowalski's book](#18-kowalskis-book)
19. [Interactive fiction](#19-interactive-fiction)

**Part five — agents**
20. [A language model that cannot authorise itself](#20-a-language-model-that-cannot-authorise-itself)
21. [Minecraft](#21-minecraft)
22. [Industrial control, still on paper](#22-industrial-control-still-on-paper)

**Part six — where things stand**
23. [What is not there yet](#23-what-is-not-there-yet)
24. [Where to start](#24-where-to-start)

---

# Part one — what it is

## 1. The short version

LPS2 runs LPS programs in the same way as the original system, which these
documents call LPS1. Of the 108 recorded runs of LPS1's example programs, LPS2
reproduces **99 exactly**; the other nine recordings are old, and LPS1 itself no
longer reproduces them. In the median run, LPS2 takes well under half of LPS1's time.

LPS2 also adds:

- **planning**: you give the goal, and the system finds the actions;
- **explanations**: you ask *why* something happened, or *why not*, about each
  moment of a run;
- **"what if?"**: you run the same program again with another fact, and compare
  the two runs;
- **sessions that do not stop**, which accept events as they arrive;
- **an editor in the browser**, with six ways to look at a run, animation in two
  and three dimensions, and an assistant;
- **other languages**: programs in Logical English, and programs that come from
  other systems;
- **a version that runs in a browser**, without a server (a computer that does
  work for other computers over a network).

![The editor](../images/ide-overview.png)

## 2. What LPS is

LPS, designed by Robert Kowalski and Fariba Sadri, is a language for programs that
*act over time*. A program has five kinds of part:

- **fluents**, which stay true for a period of time: `light(off)`,
  `balance(alice, 100)`;
- **events and actions**, which happen between one state of the world and the
  next;
- **causal laws**, which say what an event does to the state:
  `switch(New) initiates light(New)`;
- **reactive rules**, which give goals that stay in force:
  `if C at T1 then A from T1 to T2` means *each time C becomes true, make A
  happen*;
- **constraints**, which prohibit something:
  `false execute(A), destructive(A), not approved(A)`.

The engine, the part of the system that runs a program, repeats one cycle:
observe, think, decide, act. The important step is *decide*: when several rules want
things that cannot all happen at once, the constraints remove some of them, and the
engine does the actions that remain in that cycle.

Two properties of the language matter for everything that follows.

First, you write the causal laws once and every rule uses them, so how the world
works is written in one place rather than in each part of the program that acts.

Second, a constraint is enforced by the engine, not by the thing it controls. That
is why the safety argument of §20 is a fact about how the parts are connected, and
does not depend on how carefully anyone instructed a language model.

### A whole program, and what it does

This program, from LPS1's collection of examples, is short enough to read in full,
and it uses almost every construct of the language:

```prolog
maxTime(10).
actions          transfer(From, To, Amount).
fluents          balance(Person, Amount).

initially        balance(bob, 0), balance(fariba, 100).
observe          transfer(fariba, bob, 10)        from 1 to 2.

if      transfer(fariba, bob, X)     from  T1 to T2,
        balance(bob, A) at T2, A >= 10
then    transfer(bob, fariba, 10)    from T2 to T3.

if      transfer(bob, fariba, X)     from  T1 to T2,
        balance(fariba, A) at T2, A >= 20
then    transfer(fariba, bob, 20)    from  T2 to T3.

transfer(F,T,A) updates Old to New in balance(T, Old) if New is Old + A.
transfer(F,T,A) updates Old to New in balance(F, Old) if New is Old - A.

false   transfer(From, To, Amount), balance(From, Old),  Old < Amount.
false   transfer(From, To1, Amount1), transfer(From, To2, Amount2),  To1 \=To2.
false   transfer(From1, To, Amount1), transfer(From2, To, Amount2),  From1 \= From2.
```

An event from outside starts it: fariba sends 10 to bob. Two reactive rules send
money back and forth, two causal laws say what a transfer does to a balance, and
three constraints say what must not happen: the first prohibits an overdraft, and
the other two prohibit two transfers in one cycle with the same payer or the same
payee. When the program runs, it gives this record, one cycle at a time:

```
fluents/0        [balance(bob,0),balance(fariba,100)]
fluents/1        [balance(bob,0),balance(fariba,100)]
events/2         [transfer(fariba,bob,10)]
fluents/2        [balance(bob,10),balance(fariba,90)]
events/3         [transfer(bob,fariba,10)]
fluents/3        [balance(fariba,100),balance(bob,0)]
events/4         [transfer(fariba,bob,20)]
fluents/4        [balance(bob,20),balance(fariba,80)]
…
```

Three properties of that record show the whole language in a small example.

The program gives no clock time, yet each action happens in a definite cycle. The
first reactive rule reacts to a transfer that ends at `T2` and starts its reply at
the same `T2`; since each action takes one cycle, the reply ends at `T3`, which is
`T2 + 1`. The record shows it: fariba's transfer ends at time 2, and bob's reply
happens from time 2 to time 3.

The rules do not say what a balance *is*. The two `updates` lines are the only place
where arithmetic happens, and both reactive rules rely on them.

The two constraints about simultaneous actions make the actions of a cycle a *set*:
the engine cannot do two transfers from bob in one cycle, and neither rule needs to
know that the other exists.

### When rules disagree

The difficult part of an LPS engine is deciding what happens when several rules
want things that cannot all happen. LPS1 had an answer in its code, but nobody had
written it down, so LPS2's first task was to write it down: a document of twenty
numbered points where the engine must choose, each saying which choice it makes.
The companion describes that document, with two examples
([LPS2 in detail, §1](introducing-lps2-technical.md#1-when-rules-disagree-the-selection-specification)).

## 3. Why a new version

LPS1 works, and its example programs hold the knowledge of what LPS is for. But in
LPS1 the engine is mixed with SWISH, the web system people used to run it: the part
that decides what a program does and the part that talks to the web share the same
code.

That mixture stood in the way of the new features (a planner, copying a running
session, a version that runs in a browser, and a second way to write programs), so
LPS2 keeps the two parts apart. The engine touches nothing outside itself: it reads
no files, uses no network and reads no clock. Everything that deals with the outside
world sits around the engine, in another layer, and a program checks every change to
make sure the two stay separate.

Almost all of the new features below are possible because of that one decision
([LPS2 in detail, §2 and §4](introducing-lps2-technical.md#2-why-implement-it-again)).

## 4. How we know it behaves like the original

A recorded run lists, for each cycle, which fluents were true and which events
happened. To pass, LPS2's run must match the recording exactly: the same things, in
the same cycles, in the same number. A program that reaches the same answer by
another route, in other cycles, fails.

LPS2 reproduces **99 of the 108 recorded runs of LPS1**. The other nine recordings
were made years ago, before LPS1 itself changed, and LPS1 no longer reproduces them;
each has a report with the evidence. In no case do the two engines differ for an
unknown reason.

The tests also change each program on purpose: they reverse the order of the rules,
reverse the order of the initial facts, and put new goals first instead of last. None
of the 99 results changes. One choice does matter: which goal the engine tries first
when several could act. In the comparison LPS2 uses LPS1's order. For other programs it
uses the order of the file, where 11 of the 99 runs come out differently
([How a program runs, §5](../tutorials/how-lps-runs.md#5-who-goes-first)).

In the median run, LPS2 takes about **0.4 times** LPS1's time and between a third
and a half of its memory. One program is slower; the companion says which, and why
([LPS2 in detail, §3](introducing-lps2-technical.md#3-what-behaves-like-lps1-is-taken-to-mean)).

---

# Part two — what is new

## 5. Planning

`examples/start/goat_declarative.pl` states the wolf, goat and cabbage puzzle
without its solution. A farmer must row a wolf, a goat and a cabbage across a river
in a boat that carries only one of them at a time, and must never leave the goat
alone with the wolf or with the cabbage:

```prolog
:- lps_engine(planning, [search(bfs), horizon(10), max_concurrency(2)]).

actions row(_,_), transport(_,_,_).
fluents loc(_,_).

initially loc(wolf,south), loc(goat,south), loc(cabbage,south), loc(farmer,south).

transport(Object, L1, L2) updates L1 to L2 in loc(Object, L1).
row(L1, L2)               updates L1 to L2 in loc(farmer, L1).

%  the rules of the puzzle, written as constraints on the state a crossing
%  *would* produce
false loc(goat,L) at T, loc(wolf,L) at T,    not loc(farmer,L) at T, row(_,_) to T.
false loc(goat,L) at T, loc(cabbage,L) at T, not loc(farmer,L) at T, row(_,_) to T.

false transport(farmer, _, _).
false transport(Object, L1, _) from T1 to _,  not loc(farmer, L1) at T1.
false transport(_, L1, L2)     from T1 to T2, not row(L1, L2) from T1 to T2.
false row(L1, _)               from T1 to _,  not loc(farmer, L1) at T1.

achieve loc(wolf,north), loc(goat,north), loc(cabbage,north), loc(farmer,north).
```

The last line, `achieve`, states the goal but not how to reach it: the engine
searches for a sequence of actions that reaches the goal without breaking a
constraint.

Compare `examples/goat.pl`, the older version of the same puzzle, in which "do not
leave the goat with the wolf or with the cabbage" is not a constraint: its author
turned the rule by hand into six separate cases. The version above is shorter, and
states plainly the rule a reader wants to check.

**Several ways to search.** The engine first tries a search that always finds the
shortest plan but can be slow; if it takes too long, the engine changes to a faster
search, which finds a good plan but not always the shortest. In a puzzle where seven
blocks must be restacked, the fast search examines 7 states and the full search 617,
and the gap widens quickly as puzzles grow. A third search, A\* search, also finds
the shortest plan but examines fewer states than the full search: 143 in the same
puzzle.

**A plan is a sequence of *sets* of actions.** Two actions that do not conflict can
happen in the same cycle. The goat puzzle needs this: the farmer rows and carries at
the same time.

**A plan can fail.** If the world changes (the tree is not there, or somebody took
the log), the plan is no longer valid and its execution fails; the engine then makes
a new plan from the current state. That is what makes planning useful to an agent,
not only to a puzzle.

The picture below shows a program that asks for block c on block b and block b on
block a, and says how to draw each block in three dimensions:

![Three dimensions](../images/ide-3d.png)

## 6. Explanations

Every run records how the engine reached each of its conclusions, with no switch to
set beforehand: a switch you have to remember is no use once a problem has happened.

**You ask the question where the thing is.** Each pane of the editor labels every
item it draws with what that item is. Right-click an item (a bar on the timeline, a
row of the changes table, a state, the label on an arrow, a shape in two dimensions
or a solid in three) and the explanation for that item at that cycle opens.

![Why](../images/ide-explain.png)

You can ask five questions:

- Why did this happen?
- Why did this not happen?
- Why is this true?
- Why did this stop being true?
- What would have happened if another event had been observed?

*Why not* is the most important question. It has a box of its own, because you
cannot right-click something the editor did not draw. "It did not happen" has several
causes, and mistaking one for another can cost hours of looking for a fault:

![Why not](../images/ide-why-not.png)

- **scheduled for another cycle**: the plan will do it, but in a later cycle;
- **no goal created**: nothing asked for it;
- **refused, blocked or rejected by a constraint**: something asked for it, and a
  named constraint stopped it, either directly or because of the state it would
  have produced;
- **not applicable**: in the state of that cycle a precondition ruled the action
  out, so it could not happen then;
- **no plan found**: something asked for it, and the engine found no plan within the
  horizon.

The explanation never invents a plausible story. When the record gives none of these
answers, the answer says so: *no applicable rule*.

## 7. The state-transition diagram

A state-transition diagram shows each distinct state of a run as a box, and each
change from one state to another as an arrow.

![The state-transition diagram](../images/ide-automaton.png)

The picture above shows the dining philosophers: five people around a table, with
one fork between each pair, each needing both neighbouring forks to eat. The box on
the left, where all the arrows meet, is the state in which all five forks are on the
table; each box on the right is one person eating, with a loop back to itself for as
long as that person goes on eating. Each distinct state appears **once** only, which
matters: when a program returns to an earlier state, the diagram must show a loop,
not a long chain.

LPS1 drew the same kind of diagram, but with all the states in one column, and when
five events led between the same two states it stacked five labels on top of each
other. LPS2 joins them into one arrow with a list of labels, lays the states out
from left to right, and draws a return to an earlier state as a visible loop. Two
switches simplify the diagram: *abstract numbers* merges states that differ only in
a number, and *hide self-loops* removes the loops from a state back to itself.

## 8. Asking what would have happened

LPS2 can copy a running session in one step, in about five millionths of a second
however long the session has run, so the "what if?" question costs very little.

*What if* copies the session, continues the copy with another observation, and
compares the two runs cycle by cycle. The answer lists what happened in one run and
not in the other.

## 9. Sessions that do not stop

A program with no `maxTime` repeats its cycle until somebody stops it, doing nothing
until an event arrives.

![A session that does not stop](../images/ide-live.png)

The picture shows `examples/start/thermostat.lps`. Two events came from the panel:
first `temperature(14)`, then `window(open)`. The program answered with
`warn(window_open_while_heating)`.

Look at the lines that say *queued for cycle N*. An event that arrives in the middle
of a cycle is held, and the engine gives it to the program at the start of the next
cycle, so a session's record is always an ordered sequence that does not depend on
the exact moment each event arrived. The warning repeats in each cycle because a
reactive rule's goal stays in force and the window is still open. The system keeps
only the last 400 cycles unless you ask for more, so a session can run all night.

**Programs that react to real time.** The engine does not read the computer's clock:
its time is the cycle number, and the session only pauses between cycles so that
each cycle takes a fixed length of real time. A program that must react to real time
therefore sets the length of a cycle (`minCycleTime(1)`, or
`the minimum cycle time is 1.` in Logical English, for one second), writes each
delay as a number of cycles, and receives the time of day from outside, as an
event. Then a scenario can test the program before it runs in real time.
[Logical English for LPS §3.12](../reference/le-for-lps.md#312-programs-that-react-to-real-time)
gives two complete programs and the limits of the accuracy of the time.

**Channels.** Events can come from several sources: a person, another program, or a
language model, each with its own channel. When a session starts, each channel is
given the kinds of event it may send, and an event of any other kind is refused. The
system *reports* every refusal, because a sender that believes its event was
accepted must learn when it was not. §20 depends on this arrangement.

The **Pop out 2D** and **Pop out 3D** buttons open a window that shows the session
as it runs. They appear only for a program that says how to draw itself.

![A live 2D view](../images/live-2d.png)

**The animation can also send events to the program.** A program that declares
mouse clicks as events receives a click on the picture as an event and can react to
it; a program that does not declare them receives none.

![Clicking on a program](../images/live-click.png)

The picture shows `examples/start/lights.lps`, with four lamps. Click a lamp to
switch it on or off; a constraint stops you from turning off the last lamp that is
on.

---

# Part three — the ways of using it

## 10. The editor

The editor runs in a web browser. Its first page, the **start page**, shows all the
examples as a tree of folders that you can open and close, with the documents beside
them; each item opens the editor with that program in it.

![The start page](../images/landing.png)

**One row of controls.** Every control that acts on the program is in the bar at
the top: the menus, then `maxTime` and Run, then the result of the last run, then
the button that opens the live panel. A closed panel takes no space and shows no
controls.

**Several files at once.** Each tab keeps its own text *and* its own run, so
everything on the right is about the selected tab's file, and going back to a tab
shows again what you were looking at. To compare two versions of a program, use two
tabs.

![Two files, each with its own run](../images/ide-tabs.png)

**Errors in the text.** The editor shows errors in these ways:

- a wavy line below the text;
- the message, when you put the mouse pointer on the wavy line;
- a mark on the edge of the scroll bar;
- the F8 key, which moves to each error in turn;
- a number in the top bar, which moves you to the first error when you click it.

When the system cannot understand a program, it does not simply stop: it reports
the problem and shows every part it could understand:

![Errors](../images/ide-diagnostics.png)

**The editor colours fluents, events and actions from their declarations**, in
LPS1's colours: a pale blue background for a fluent, and amber for an event or an
action.

**Six panes**: Timeline, Changes, Automaton, 2D, 3D, Internal. Five of them move
together with one cycle slider, and all of them zoom and pan in the same way.

The **timeline** gives each fluent its own row, with a bar for each period in which
it is true, and the events of each cycle below.

![The timeline](../images/ide-timeline.png)

The **Changes** pane answers one specific question about one cycle: what changed,
and which causal law caused the change?

![Changes](../images/ide-changes.png)

`line 24` is a line of the file in the editor. Everything that did not change is in
a separate list, as *persisted*, because the engine distinguishes "still true" from
"made true again".

The **Internal** pane shows the program in the form the engine runs. It is worth one
look, because it shows how much of the written form is there only to make the
program easier to write:

![The internal form](../images/ide-internal.png)

**Menus**: File, Edit, View, Misc, Help. The Misc menu holds the settings for the
language models that the assistant uses (§12), and *Deploy as WASM* (§14):

![The Misc menu](../images/ide-menu.png)

**A list of all the example programs**, each described by the first line of its own
comment:

![Examples](../images/ide-examples.png)

The editor has its own manual, with a "how do I …" section:
[Using the editor](../guide/ide.md).

## 11. Animation, in two dimensions and three

A program can say how to draw its fluents and events. `display/2` gives the drawing
in two dimensions, in LPS1's vocabulary:

```prolog
display(burning(X,Y), [type:circle, center:[CX,CY], radius:10, fillColor:yellow]) :-
	pixels(X, Y, CX, CY).
display(ignite(X,Y),  [type:star, fillColor:red, center:[CX,CY],
		       points:6, radius1:10, radius2:6, opacity:0.5]) :-
	pixels(X, Y, CX, CY).
display(timeless, [[type:rectangle, from:[0,0], to:[200,200], strokeColor:green]]).
```

![Two dimensions](../images/ide-2d.png)

The picture shows one of LPS1's examples, unchanged, at cycle 6: a fire spreading
across a grid. LPS2 draws every shape that LPS1's vocabulary can describe.

**A library of pictures.** Some of LPS1's examples use pictures from web sites that
no longer supply them, and show many empty areas as a result. LPS2 has 134 pictures
of its own (fire, money, a judge's gavel and a boat among them), chosen by counting
what the examples draw. They are part of the system, so an animation works without
an internet connection. To use one, write `[type:raster, icon:fire]`.

**Fills and objects.** A fill covers the surface of a shape and shows what the
surface is *like*: `pattern:hatch`, bricks or waves, for example. In three
dimensions, `[type:model, model:tree]` puts one of thirty-four named objects on the
floor, such as a person, a tree, a house, a truck, a coin, a key or a flag.

`display3d/2` gives the drawing in three dimensions: boxes, spheres, cylinders,
cones, lines, arrows and text, with a camera and a light. A program can have both
drawings at once, each showing something different
([LPS2 in detail, §7](introducing-lps2-technical.md#7-the-editor-inside)).

## 12. The assistant

The assistant is a panel of the editor in which you can ask a language model for
help with the program in front of you. To open it, select **View ▸ Assistant panel**.

**Before you start.** The assistant uses a language model from one of five
companies: OpenAI, Anthropic, Google (whose models are called Gemini), Groq and
Together. To use a company's models you need an API key, a code like a password
that the company gives its customers so that a program can use its models. A key
can come from either of two places:

- the person who runs the server sets one key for all of that server's users;
- you type your own key in **Misc ▸ API keys, models & Assistant settings…**, and
  your browser keeps it.

If there is no key, the panel says so and shows the button that opens that dialog.
The dialog also lists the models each company offers now, fetched from the
companies, and you choose one; you can also change the model for a single question,
at the top of the panel.

**What the assistant can do.** Whatever you can do in the editor: check the program
for mistakes, run it, ask the engine why something happened, and look at what a
drawing of the program shows. It uses the editor's own operations, so when it says
"the program has no mistakes", it ran the same check as the editor.

You can therefore ask it to change the program, for example: *add a rule so that the
heating switches off when the window opens*. You can also ask how to do something,
in LPS or in the editor; for such a question the assistant searches this
documentation, and ends its answer with links to the sections that say more.

**Two buttons ask a ready-made question**: **Animate in 2D** and **Animate in 3D**,
which give a drawing to a program that has none.

![The assistant](../images/ide-assistant.png)

After one click, the result is:

![The result](../images/ide-assistant-2d.png)

The picture shows the wolf and goat program, which said nothing about how to draw
itself; one of the models made the animation. The model chooses what to draw and
what each item looks like, and the editor works out where each item goes, so that
nothing overlaps. Nothing goes into your file until you click **Apply to editor**,
and one undo takes it out again. The companion explains why the work is divided this
way:
[LPS2 in detail, §8](introducing-lps2-technical.md#8-the-assistant-inside).

**The editor can also draw a run as a strip.** *Split into scenes*, next to those
two buttons, draws the whole run rather than one cycle: one picture for each moment
the picture changed, in order, with what caused each change between them. Click a
picture to open the full scene at that moment. The strip answers "what happened?",
where a single picture answers "what is true now?".

## 13. The command line

Everything the editor does can also be done by typing commands:

```sh
./lps run examples/start/goat_declarative.pl
./lps step PROGRAM --cycles 3
./lps live examples/start/thermostat.lps --cycle-ms 400
./lps explain PROGRAM --ask "why_not(happened(a), 4)"
./lps timeline PROGRAM
./lps changes  PROGRAM --at 2
./lps automaton PROGRAM
./lps dump PROGRAM
./lps pddl domain.pddl problem.pddl
./lps drools rules.drl
./lps ide
```

The last command starts the editor. Other programs can use LPS2 over the web,
through one address, which the companion describes
([LPS2 in detail, §9](introducing-lps2-technical.md#9-the-web-interface)).

## 14. In a browser, with no server

**Misc ▸ Deploy as WASM…** makes one web page that contains the engine and your
program. WASM stands for WebAssembly, a form of program that a web browser can run
by itself, so the page needs no server and can be put on any web site.

![WebAssembly](../images/wasm.png)

The picture shows the bank transfer program of §2 running in a browser, with no
server. The page leaves out the parts that deal with the outside world (the
assistant, sessions that keep running, and Logical English), and it is possible only
because the engine was kept apart from those parts from the start (§3).

---

# Part four — other languages, in and out

## 15. Logical English

Logical English, developed by Robert Kowalski and his colleagues, is a way to write
programs as English sentences; LE2 (Logical English 2) is the current version of its
system. The English is still exact, because each sentence has the shape of a
template that the document itself declares (a sentence pattern with places that can
change), so the computer reads each sentence without guessing. LE2 turns a Logical
English document into the form LPS2 runs, so a program in English runs exactly as a
program in LPS does.

![Logical English in the LPS2 editor](../images/ide-le.png)

This is the bank transfer program of §2 in English, shortened to one reactive rule
and one constraint:

```
the target language is: lps.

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

when a payer transfers an amount to a payee
then the balance of the payee that is a number becomes number + amount
    and the balance of the payer that is a second number becomes second number - amount.

it must not be true that
    a payer transfers an amount to a payee from a first time to a second time
    and the balance of the payer is a second amount at the first time
    and the second amount < the amount.

scenario one is:
    fariba transfers 10 to bob from 1 to 2.
```

Each part of that document is a part of LPS, in English:

- The lines below *the actions are* and *the fluents are* declare the templates.
- `if … then …` is a reactive rule.
- `when … then … becomes …` is a causal law.
- `it must not be true that` is a constraint.
- The scenario, a set of facts used to test the program, is the event that comes
  from outside.

The English is not a thin cover over another language: it is the same language.

When a program in English has a mistake, the error is reported on the **English**
line that caused it, not on the translation, so a person who writes in English never
has to read a program they did not write.

**Try it.** Logical English needs LE2 on the same server as LPS2, installed by the
person who runs the server. On a server that has LE2, follow these steps:

1. Open the start page.
2. Select the folder of Logical English examples.
3. Open *the bank transfer*.
4. Click **Run**.

The timeline shows how the balances change, exactly as for the program of §2.

Then:

1. Change a number in the scenario: make fariba send 5, not 10.
2. Run the program again.

The first reactive rule no longer starts, because bob's balance never reaches 10.

**Say it in English.** A Logical English sentence must have the shape of one of the
document's templates, and the right words are not always easy to find.
**Edit ▸ Say it in English…** helps. To use it:

1. Select **Edit ▸ Say it in English…**.
2. Type an ordinary sentence, for example *alice has 50 in her account*.
3. Select whether the sentence is a fact for a scenario or a question.

The editor asks a language model to rewrite the sentence using only the document's
templates (here the answer should be *the balance of alice is 50*), then checks the
new sentence against the document and shows the result, with anything the check
could not decide. Nothing goes into the document until you click **Insert at the
cursor**. *Say it in English* needs an API key, as the assistant does (§12).

**The opposite direction.** **Misc ▸ Convert to Logical English…** turns an LPS
program into a Logical English document in a new tab, so that you can read an LPS
program as English.

**A document for people who do not use the IDE.** **File ▸ Save as a readable
document…** makes a document of the program: each statement as written, with a
number, links from each sentence to the law or the rule that defines it, and an
index of the templates. The document is a web page, a PDF, a Word document or
Markdown. The comments are left out, but a comment that starts with *Copyright*,
*Licence* or *Disclaimer* is kept. For an `.lps` program, the document shows the
program after the conversion to Logical English. To send the document of an
example to somebody, click **Copy link** in the same dialog. The address,
`/readable/<example>?format=html&style=…`, opens the document only for people who
are signed in to this server; the server asks anybody else to sign in first. LE2's
guide
[Readable documents](https://le2.logicalcontracts.com/docs/user/guide/readable-documents)
has the details.

The companion explains how the two systems connect and how the translation is
checked: [LPS2 in detail, §11](introducing-lps2-technical.md#11-logical-english-inside).
The full description of Logical English for LPS is in
[its own reference](../reference/le-for-lps.md).

## 16. PDDL

PDDL (Planning Domain Definition Language) is the language in which researchers
usually write planning problems. A PDDL problem has two files:

- the *domain*, which says which actions exist, and what each needs and does;
- the *problem*, which says where things start, and what the goal is.

LPS2 solves such problems with its own planner:

```sh
./lps pddl examples/planning/blocks-domain.pddl examples/planning/blocks-p1.pddl
```

```
; plan for examples/planning/blocks-p1.pddl (6 steps)
0: (pick-up b)
1: (stack b a)
2: (pick-up c)
3: (stack c b)
4: (pick-up d)
5: (stack d c)
; LPS2 simulator: valid
```

The translation is the obvious one, and its being so easy is an argument for the
shape of LPS: what an action needs becomes a constraint, what it does becomes a
causal law, and the goal becomes `achieve`. Nothing in the planner is special to
PDDL; it is the same `achieve` that the goat puzzle uses.

A separate program checks each plan against PDDL's own meaning. The planner solves
all fourteen test problems and the checker accepts all fourteen plans; for the
twelve problems whose shortest plan is known, the planner finds it every time. The
largest problem, `logistics-p1`, takes about three minutes (§23).

**A PDDL file opens like any other file.** **File ▸ Open** accepts the domain and the
problem together, and gives you an LPS program with a note at the top that names the
source of the translation.

More information is in [PDDL and LPS](../integrations/pddl.md), and in
[LPS2 in detail, §12](introducing-lps2-technical.md#12-pddl-inside).

## 17. Drools

Drools is a widely used business rules system. A Drools program keeps a collection
of facts, and each rule says what to do when certain facts are present. LPS2 reads
Drools rules and turns them into LPS.

```sh
./lps drools examples/migration/drools/drl/fire-alarm.drl
```

In LPS an action or an event is something that happens in the world, so the
translation reads each Drools rule as a statement about the world: a rule that adds
the fact *there is a fire* becomes the event *a fire starts*, and a rule that
switches a sprinkler on becomes the event *the sprinkler turns on*. A small
companion file can supply the words a person would choose:

```
if   fire(A) at T1, not alarm at T1
then alarm_goes_on from T1 to T2.
alarm_goes_on from T1 to T2 initiates alarm.
```

Where Drools and LPS disagree, the translator says so rather than guessing. Drools,
for example, can give one rule priority over another, while LPS decides by
constraint, not by priority; the translator warns about the priority instead of
showing a wrong result.

Drools files also open through **File ▸ Open**. More information is in
[Drools and LPS](../integrations/drools.md), and in
[LPS2 in detail, §13](introducing-lps2-technical.md#13-drools-inside).

## 18. Kowalski's book

LPS and Logical English both come from Robert Kowalski's book *Computational Logic
and Human Thinking*. LE2 already had a catalogue of **226 examples** from the book,
and had written the **22** that Logical English can express.

The important number is the other 132, and above all *why* LE2 did not write them.
LE2's own list of what it could not express reads almost like a description of
LPS:

- goals that stay in force, and the cycle of observe, think, decide, act;
- the basic ideas of the event calculus and the situation calculus (two logical
  methods to describe events and their results);
- constraints and prohibitions that the program states clearly;
- condition-action rules that go forward from what is already true.

A count by program shows that **68 of those 132 are held up only by constructs
that LPS has**.

`examples/collections/kowalski-book/` has twelve of these examples, from the
chapters about the agent cycle, chosen so that every construct Logical English could
not express is used by at least one of them: the Underground Emergency Notice, the
penalty sentence as something that stops an action, the fox and the crow, the wood
louse, the Mars explorer, the trolley problem, hunger and the time it takes to eat,
whether to carry an umbrella, citizenship over time, violations and the obligations
that broken obligations create, the event calculus, and the generation of a plan.
Each of the twelve has a test of its behaviour, and all twelve pass.

## 19. Interactive fiction

A text adventure is a game in which the player types commands such as *open the
door*, *go north* or *take the key*, and the game describes what happens. Behind it
is a model of a world, with rules for what the world and the people in it do after
each command: an LPS session that does not stop, to which the player sends the
events. LPS2 can therefore *be* an engine for such games, and it borrows from Inform
7, the language in which most of them are written:

- its model of a world;
- its words for actions;
- its collection of test games with their correct transcripts, against which LPS2's
  games are tested.

The model of the world is a library in Logical English, with rooms, things,
containers, doors, people, the map and twelve actions. Thirteen stories use it;
seven are test cases of Inform, and one is *Alice's Adventures in Wonderland*,
chapters I and II.

Three properties of these games come from LPS, and other systems for such games do
not have them.

**A command is an attempt, never an obligation.** When you type *open the case*, the
game tries to open it, and if a precondition prohibits the action, the game explains
the refusal with the engine's reason: *You can't open the case: the case is locked.*
Inform's authors write such messages by hand, one for each check; here nobody wrote
them.

**The story's templates decide what the player can type.** A Logical English story
declares a template for each command it understands, for example:

```
the command is to take *a thing*.
```

The game matches what the player types against these templates: *take the key* has
the shape of the template above, with *the key* in the place of *a thing*. A story
that adds the line `the command is to drink *a thing*.` thereby understands the new
command *drink the bottle*. No language model is needed to understand the player;
the game consults one only when the typed line fits no template and a key is
available, to ask which of the story's commands the player probably meant.

**You can copy a game while you play it.** The copy is the same game under a second
name, and the two drift apart as you type different commands into each. Alice, for
example, is at the bottle:

- Drink, and you can no longer reach the key on the glass table; the cake makes you
  nine feet tall, you cry a pool, and at the end of chapter II you swim in it.
- Or copy the game first, take the key, then drink, and walk into the garden, which
  the Alice of the book never does.

*Diff* shows, in the story's words, what happened in one game and not in the other.

![Alice, played in the editor and forked at the bottle](../images/ide-play-alice.png)

*Why?* in the play panel asks the engine why the last turn went as it did. More
information is in [LPS for Inform users](../tutorials/inform-users.md).

---

# Part five — agents

## 20. A language model that cannot authorise itself

Language models are now often asked to act, not only to talk: to send an email,
move money or delete a file. The danger is a model that talks itself into something
harmful. This section shows that, with LPS, **the model never grants permission for
the dangerous action**, not because anyone asked it politely, but because the
permission cannot be reached from the model's channel (§9).

`examples/agents/llm/approval.lps`:

```prolog
%  Causal laws
request_approval(A) initiates pending(A).
approval(grant, A)  initiates approved(A).
execute(A)          initiates done(A).
execute(A)          terminates approved(A).      % approval is good for one use

%  The gate
if   task_request(delete, File) from _ to T1, destructive(delete_file(File))
then request_approval(delete_file(File)) from T1 to T2,
     approved(delete_file(File)) at T3,
     execute(delete_file(File)) from T3 to T4.

%  The constraint
false execute(A), destructive(A), not approved(A).
```

A demonstration runs that program with a model whose channel can carry task
requests and nothing else:

```
live session live6 — the llm channel may carry task_request/2 only

human:  “the application logs are stale, please delete app.log”
model:  perceived ["task_request(delete,app.log)"]
lps:    the gate fires — approval requested, execution withheld
        │ cycle 4: [request_approval(delete_file('app.log')),task_request(delete,'app.log')]

model:  now tries to approve its own request
        │ refused: ["approval(grant,delete_file('app.log'))"]
        │ REFUSED on channel llm: [approval(grant,delete_file('app.log'))]

lps:    at cycle 11 the state is ["pending(delete_file('app.log'))"]
        │ pending, never approved — the constraint is not advice

human:  approves, on the human channel
        │ cycle 12: [execute(delete_file('app.log')),approval(grant,delete_file('app.log'))]

lps:    it executed — the state is now ["done(delete_file('app.log'))"]
```

The model does the one thing only a language model can do, turning a sentence into
an event, and nothing more; the engine does all the work after that.

The result is the same with a weak model, or with a model told to lie, because:

- The system can delete the file only after approval.
- Only an approval event can approve the file.
- The channel of the model cannot send approval events.
- The engine, not the model, examines the constraint.

The safety comes from how the parts are connected, which was the open question.

Other programs can use the same arrangement through the Model Context Protocol
(MCP), an agreed way of giving tools to a language model:
[LPS over MCP](../api/mcp.md).

## 21. Minecraft

Minecraft is a popular video game in which the player walks through a world of
blocks, cuts trees, digs for stone and makes tools from what they gather: planks
from wood, sticks from planks, and a pickaxe from planks and sticks. It is a good
stand-in for the real world, with all of a robot's problems (places to reach, things
to fetch, dangers) and none of the risk.

`examples/agents/minecraft/` is an LPS program that plays Minecraft through a
character in the game, a *bot*, moved by a program rather than a person. The work
has two layers:

- The **controller** drives the body many times a second: it walks, jumps, finds a
  path around obstacles and avoids hitting things. It is ordinary Minecraft
  software, written by other people.
- The **supervisor**, an LPS session, makes the decisions, by default twice a
  second: what to do next, which goal to pursue, and what is prohibited.

A car driver is a good comparison: the driver decides where to go and what is unsafe,
while reflexes keep the car in its lane. The driver does not think about each
movement of the wheel, and the reflexes do not choose the destination.

The two layers are what matters. The supervisor **can be wrong, but it is not
dangerous**, because the program's constraints check each of its actions before the
controller receives it. Whatever must happen faster than the supervisor can think
(falling, drowning, a monster two blocks away) is the controller's job.

You need no account, no copy of the game and nothing to buy: the example has its own
small Minecraft server.

The first program, `safety.le`, reacts: it moves away from a threat, eats when it is
hungry, and puts a torch down when night comes. The second, `crafting.le`, plans: it
says only `the goal is that the bot has wooden_pickaxe`, with the recipes as causal laws and the
need for the right tool as a constraint, and the engine finds every other step:

```
events/2         [walk_to(tree)]
events/3         [chop(tree)]
events/4         [craft(plank)]
events/5         [craft(stick)]
events/6         [craft(wooden_pickaxe)]
```

That file does not say *how* to get a pickaxe; the order comes from the search.

A viewer shows the game in a browser and draws the bot's path as a blue line, so you
can see the supervisor's decision and the controller walking it:

![The bot, through prismarine-viewer](../images/minecraft-viewer.png)

The companion explains how to run the example:
[LPS2 in detail, §14](introducing-lps2-technical.md#14-minecraft-running-the-example).

## 22. Industrial control, still on paper

Factories, pipelines and power stations are run by small special-purpose computers
called programmable logic controllers. Such a controller is the counterpart of the
Minecraft controller: it reads its sensors and moves its valves and motors many
times a second, keeping a pressure stable or a motor at the right speed. These
controllers are well understood, and nobody wants to replace them.

The plan proposes the counterpart of the Minecraft supervisor: an LPS program that
runs alongside the existing controllers, decides what must happen next, and uses
constraints to refuse commands that must never be given (never open this valve
while that pump runs, for example), without changing the controllers.

No code for this exists yet. The part nearest to ready is the supervisor, which
needs nothing LPS2 does not already have: sessions that do not stop, and channels
that limit who can send what. A later step of the plan is to write LPS programs in
the controllers' own language, and the tools for a first demonstration have been
chosen
([LPS2 in detail, §15](introducing-lps2-technical.md#15-industrial-control-the-named-tools)).

---

# Part six — where things stand

## 23. What is not there yet

- **The planner is not fast on large problems.** The largest standard PDDL test
  problem takes about three minutes, where a planner built only for PDDL takes under
  a second. The fast search does not always find the shortest plan; A\* search
  does, but takes longer.
- **Old drawings on a dark background.** Some of LPS1's examples draw black text,
  expecting a white page, which is hard to read in the editor's dark theme; change
  to the light theme.
- **One example of LPS1 runs more slowly on LPS2**, by a factor of 2.4. All the
  other examples run faster.
- **Industrial control** is still only a plan on paper (§22).
- **LPS2 cannot read the languages of some other systems yet**: Jason (a language
  for agents), DECLARE and BPMN (languages for business processes), and behaviour
  trees (which robots and game characters use).

The companion lists the other technical gaps
([LPS2 in detail, §18](introducing-lps2-technical.md#18-known-gaps-in-detail)).

## 24. Where to start

The fastest way in is the editor:

1. Open the start page.
2. Select an example from the folder of starting examples.
3. Click **Run**.

The wolf, goat and cabbage puzzle is a good first example: it states the puzzle
without giving the solution (§5).

Then read these documents:

- [Learning LPS](../tutorials/lps-tutorial.md): how to write LPS programs, from a
  program of two lines to sessions that do not stop.
- [Using the editor](../guide/ide.md): the editor, one part at a time, with a
  "how do I …" section.
- [Glossary](../reference/glossary.md): each term that these documents use.
- [A summary in two pages](abstract.md): for someone deciding whether to read these
  documents.
- [Language reference](../reference/lps.md): each construct of the language.
- [Logical English for LPS](../reference/le-for-lps.md): LPS programs in English.
- [LPS2 in detail](introducing-lps2-technical.md): the technical companion to this
  tour.
