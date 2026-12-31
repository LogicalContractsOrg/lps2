# LPS2 in detail

*Kind: overview (technical companion) · Audience: programmers, and readers who know LPS1 · Status: current (checked 2026-12-08)*

[Introducing LPS2](introducing-lps2.md) is the tour for new users: it shows what
LPS2, the second implementation of the Logic Production System, does while it runs.
This companion gives the details the tour leaves out:

- how the engine was compared with LPS1, the original system;
- how the parts of the system are arranged;
- how each feature works inside;
- what the construction of the system taught.

Each section names the section of the tour that it expands. The
[glossary](../reference/glossary.md) defines the terms, and the development plan,
including the parts that do not exist yet, is the
[plan of record](https://github.com/LogicalContractsOrg/lps2/blob/main/docs/project/plan-of-record.md).

---

## Contents

1. [When rules disagree: the selection specification](#1-when-rules-disagree-the-selection-specification)
2. [Why implement it again](#2-why-implement-it-again)
3. [What "behaves like LPS1" is taken to mean](#3-what-behaves-like-lps1-is-taken-to-mean)
4. [How the system is arranged, and what that buys](#4-how-the-system-is-arranged-and-what-that-buys)
5. [Differences from LPS1, in one table](#5-differences-from-lps1-in-one-table)
6. [Planning, explanations and sessions, inside](#6-planning-explanations-and-sessions-inside)
7. [The editor, inside](#7-the-editor-inside)
8. [The assistant, inside](#8-the-assistant-inside)
9. [The web interface](#9-the-web-interface)
10. [WebAssembly](#10-webassembly)
11. [Logical English, inside](#11-logical-english-inside)
12. [PDDL, inside](#12-pddl-inside)
13. [Drools, inside](#13-drools-inside)
14. [Minecraft: running the example](#14-minecraft-running-the-example)
15. [Industrial control: the named tools](#15-industrial-control-the-named-tools)
16. [Deploying it](#16-deploying-it)
17. [How it was built, and what that cost](#17-how-it-was-built-and-what-that-cost)
18. [Known gaps, in detail](#18-known-gaps-in-detail)

---

## 1. When rules disagree: the selection specification

*Gives more information about §2 of the tour.*

The hard part of an LPS engine is deciding what happens when several rules want
things that cannot all happen. LPS1 had an answer, in its code, but nobody ever wrote
it down, and without it the instruction "implement LPS again" is underspecified.

[`selection-spec.md`](https://github.com/LogicalContractsOrg/lps2/blob/main/docs/dev/semantics/selection-spec.md) is that missing
document: twenty numbered points where the engine must choose, each recording the
choice it actually makes. SP1 to SP15 came from a study of LPS1; SP16 to SP20 were
found while LPS2 was being built.

Two examples show the kind of question it answers. Both concern the order of the
steps, which the specification numbers and calls phases, within one cycle of LPS1's
engine.

**The step that seems to move the state forward does not.** LPS1 has a step called
`updateFluents`, but in LPS1's default mode the engine never runs it: the state moves
forward in two later steps, `updateNextStateFluents` and `copyNextState`. The plan's
first description of the cycle said otherwise, and the specification records the
correction.

**Phase 10 is one step, not three.** In this phase the engine accepts what was
observed, works out the goals, and checks the preconditions of the selected actions
(a precondition being a constraint that says when an action must not happen), all
together. Since the engine can backtrack through any part of the phase, an action
whose precondition fails at the *end* of the phase can send it back to the *start*,
where the observed events come in. That behaviour is part of the language's meaning
(selection point SP11), not a detail of how the engine is built.

The document also marks each point as *load-bearing* or *incidental*. A future
engine may differ from LPS1 at the incidental points; the load-bearing ones are what
the recorded runs actually test.

## 2. Why implement it again

*Gives more information about §3 of the tour.*

LPS1 is about 5,000 lines: `engine/interpreter.P`, `utils/psyntax.P`, a table of
the notation's symbols, and a small store. It works, and its example programs hold
the knowledge of what LPS is for.

But LPS1 keeps everything in one place. A single file, `interpreter.P`, contains:

- the cycle;
- the part that calculates goals;
- the part that updates the state;
- the tests;
- the connections into SWISH, the web system that people used to run LPS1;
- the control of work that occurs in parallel;
- the server mechanism.

That file mentions "thread" 48 times, most of them near the layer that answers
queries. The program, which does not change, and the session, which does, live in
the same Prolog module, chosen at run time and reached through `u_call/1` and similar
predicates.

This is not a criticism: a research engine that later acquired a web interface always
looks like that. But the same arrangement rules out four things: a planner, a session
you can copy, a version that runs in a browser, and a second way to write programs.
All four follow from one change: **keep the program separate from the session, and
keep the engine free of everything else.**

LPS2 was written from the plan, `selection-spec.md`, and observation of what LPS1
does. Reading `interpreter.P` was always intended, and the plan treats the table of
symbols and the internal vocabulary as declared parts of the contract between the two
engines. But nobody copied LPS1 line by line: goal reduction was written against the
twenty numbered rules, so the new engine keeps LPS1's accidents only where the
specification says they matter.

## 3. What "behaves like LPS1" is taken to mean

*Gives more information about §4 of the tour.*

A recorded run is a file of Prolog facts, `lps_test_result(Stage, Cycle, Count)`
and `lps_test_result_item(Stage, Cycle, Term)`, where the stage is `fluents`,
`events` or `composites`. Two runs match only if the counts are equal; the test then
sorts the two sets of items and compares them, allowing only the names of variables
to differ.

So the order of items *within* a cycle does not matter, but **the cycle of each item,
the number of items and the shape of each term must all be identical**. That is far
harder to satisfy than "the examples still give sensible answers": a program that
reaches the same answer by another route fails.

| result | meaning | count |
|---|---|---:|
| a | the same after each change that the test makes on purpose | **99** |
| b | depends on a choice; needs a rule that is stated | 0 |
| c | is different when it runs again with no change | 0 |
| documented | the recording is old | 3 |
| documented | old, recorded in 2019 | 6 |
| **unexplained failure** | | **0** |

The deliberate changes were part of the tests from the start, not added later. Each
program is run again in four more ways:

1. with its rules and facts in the opposite order;
2. with the list of initial fluents in the opposite order;
3. with new goals at the start of the waiting list, not at the end;
4. written again with no change, as a check of the check itself.

A test whose result changed under one of these would depend on a choice, and such a
choice must be *stated*, not left as an accident. No test changes.

On 31 December 2026 LPS2 changed one choice on purpose: of several goals that could
act, it tries the one that has waited longest and then the one whose rule is written
first, where LPS1's order followed neither. Eleven of the 99 runs come out differently
in the new order, so these tests ask for LPS1's, with the option `order(lps1)`.

For each of the nine documented cases, `conformance/adjudicated.pl` gives the
evidence. Six are recordings from 2019, on SWI-Prolog 8.1.1, made before LPS1 began
recording `real_date_begin/1` as a composite event; LPS1 itself fails those six
today, with exactly the diagnosis LPS2 gives. One records ten cycles of a program
that now declares `maxTime(8)`, one was recorded before a `maxRealTime` declaration
was added, and the last, `prospectiveGoat`, is a 2017 recording with no `composites`
records.

One more finding concerns how LPS1 runs its own tests: **LPS1 compares only the
cycles the run actually reached**, so a run that stops halfway passes. The tests
described here make their own strict decision and report LPS1's beside it; two of
LPS1's tests pass in LPS1 without checking some recorded cycles.

`--engine cross` runs the two engines and compares them with each other rather than
with the recording; when a recording is out of date, only that direct comparison
means anything.

**Speed.** On the median program of the collection, LPS2 takes about 0.4 times
LPS1's clock time and a third to a half of its memory (`tools/compare_engines.pl`).
One program is slower: `prospectiveGoat2` takes 2.4 times as long, because it
re-checks the look-ahead constraints for every action it considers. Making it faster
means restructuring that check, a change that deserves its own full test run rather
than a quick fix with a stopwatch, so the problem stays open.

## 4. How the system is arranged, and what that buys

*Gives more information about §3 of the tour.*

LPS2 is about 32,500 lines of SWI-Prolog, comments included (about 25,000 without
comments and blank lines), in three layers, plus the editor that runs in the
browser. The counts are of 8 December 2026:

```
src/core/     the engine. No input or output, no threads, no clock, no C.   6,992 lines
src/syntax/   between the written forms and the internal form; translators  8,408 lines
src/edges/    everything that touches the world: files, CLI, HTTP, models  17,086 lines
```

`tools/lint_core.pl` enforces the first of these lines: no code in `src/core/` may
use

- threads;
- sockets (connections to other computers);
- HTTP, the method that requests use to go across the web;
- `process_create`, `shell` or `get_time`;
- predicates in the C language;
- random numbers;
- the reading and writing of files.

The one deliberate exception is `b_setval` and `nb_setval`, which are
process-local, deterministic and undone on backtracking. They are used by
`src/core/lps_store.pl`, whose first comment explains why the engine needs them, and
by the planner.

The rule exists for a reason, and four benefits follow from it.

**A session is a term that nothing ever changes**, so `lps_session_fork/2` copies it
in one step: the copy and the original are the same term under two names. The plan
had designed a two-part copy-on-write store, which turned out to be unnecessary; a
copy measures at **about 5 microseconds, whatever the session's size**
(`tools/bench.pl`).

**The engine is told the time and never reads a clock.** The outer edge of the
system sets a session's pace, two cycles a second for example, in one predicate of
`src/edges/lps_live.pl`, so a real-time session and an ordinary run use the same
engine doing the same work.

**The whole engine compiles to WebAssembly** (§10), the form of program a web browser
runs. Putting `src/core/` and `src/syntax/` into one self-contained page took one
day, because the half of the system that touches the world was already separate.

**You can check that a run gives the same result every time.** The deliberate
changes of §3 are possible only because a run depends on the program, the options
and the observations, and on nothing else.

## 5. Differences from LPS1, in one table

| | LPS1 | LPS2 |
|---|---|---|
| **Language** | reactive rules, causal laws, constraints, composite events, intensional fluents | the same, and also `achieve` and `display3d/2` |
| **Planning** | goal reduction; `prospectively` to look ahead | `achieve`, with a breadth-first search, a greedy best-first search or an A\* search, or the system selects one; a set of actions in each cycle; a new plan when a plan fails |
| **Explanation** | — | a record of how the engine reached each conclusion, kept for each run; five types of question; seven answers to *why not*, and "no applicable rule" when none applies |
| **What if** | — | `lps_session_fork/2`, approximately 5 microseconds; `what_if` compares two runs |
| **Running without end** | yes, with real-time options | yes; events can also arrive over the network while the program runs, and each channel can send only some events; the system keeps only a limited history |
| **Errors** | Prolog errors | ordered reports with `src(File,Line,Col,Kind)`, which stay correct after the translation from Logical English |
| **2D animation** | paper.js, in SWISH | Konva, the same `display/2` words, the y axis in the correct direction, a library of pictures on the same computer, and shapes that you can click |
| **3D animation** | — | three.js, controlled by `display3d/2` |
| **State diagram** | `godfa/1`, one column | in layers; arrows that go in parallel become one arrow; a return to an earlier state shows as a loop; in the editor and on the command line |
| **Editor** | SWISH | Monaco: one set of colour rules for LPS and Prolog, made from the table of symbols of the engine; errors shown on their line; menus; a list of examples; you can change the size of each panel |
| **Assistant** | — | a language model, from one of five suppliers; its tools are the operations of the editor |
| **Ways in** | LPS syntax, `.lpsw`, lps.js | LPS syntax (the syntax of LPS1), the internal form, Logical English, PDDL, Drools, Inform 7; not the syntax of lps.js |
| **Ways to run it** | a SWISH server | the command line, one web address (and a second for MCP clients), a packaged image ready to run on a server, WebAssembly, a Solidity contract |
| **Keeping the engine self-contained** | not tried | examined by a program |

## 6. Planning, explanations and sessions, inside

*Gives more information about §5 to §9 of the tour.*

**Explanations.** The questions are `why(happened(A),T)`, `why(holds(F),T)`,
`why(stopped(F),T)`, `why_not(happened(A),T)` and `why_not(holds(F),T)`, with
`what_if(Events,T)` beside them; `tools/explain_test.pl` checks 27 cases of them
(27 of 27 pass, run on 8 December 2026). `why_not(happened(A),T)` gives one of seven
answers: `scheduled_for_another_cycle`, `no_goal_created`,
`refused_by_constraint` (an observed event that a constraint refused),
`blocked_by_denial`, `rejected_by_prospective_constraint`, `not_applicable` (a
precondition held in the state of that cycle) and `no_plan_found`. When the record
supports none of them, the answer is `no_applicable_rule`, never a guess.

**What if.** `what_if(Events, T)` copies the session with `lps_session_fork/2`,
continues the copy with the other observation, and compares the two records the way
the tests compare a run with a recording, by stage and by cycle, with only variable
names allowed to differ. So the answer to "what would have happened?" is in the same
terms as a failing test.

**The state-transition diagram.** `./lps automaton PROGRAM` prints the diagram, and
the web interface's `automaton` operation returns it as JSON.

**Sessions that do not stop.** A clock-watching loop in `src/edges/lps_live.pl` sets
the pace; it is the only place in the system that reads the clock to keep a *rate*,
and the engine's own time of events is unaffected. A session starts with a list
that gives, for each source, the kinds of event (named as predicates) it may send:

```json
{ "llm":   ["task_request/2"],
  "human": ["approval/2", "task_request/2"] }
```

A live picture can send the mouse events `lps_mousedown/3`, `lps_mouseup/3` and
`lps_mousedrag/3`, but the server takes from the program itself which of them it
accepts (only those the program declares), so opening an animation cannot be used to
inject an event that is not permitted.

## 7. The editor, inside

*Gives more information about §10 and §11 of the tour.*

`./lps ide` serves the editor on port 3060 unless you give another (`--port`).
esbuild bundles the editor from `ui/` into `src/ide/dist/`; Node.js is needed to
build it but not to run it, and the packaged image that serves the finished editor
does not contain Node.js.

**One set of colour rules** covers LPS and the Prolog you can write inside an LPS
program. It is generated from the engine's own table of symbols
(`tools/gen_monarch.pl`), so the editor always agrees with the reader. The editor
colours fluents, events and actions from the program's declarations, and the same
analysis gives completions as you type: `loc(wolf,north)` and `row(south,north)`
have exactly the same shape, and only the declarations say which is a fluent.

Monaco, the editor component, has its own features (the context menu, find and
replace, folding, highlighting of a name's other occurrences), but each must be
enabled separately, and the minimal installation gives none of them; an earlier
version of this editor had a context menu that did nothing for that reason.

The timeline reads the `stage(fluents, Cycle, Items)` records, the same records the
tests compare with LPS1's recordings, so no part of the engine has to be switched on
for the timeline to appear.

**There are two editors, on purpose.** LE2's editor, `/LogicalEnglish2/editor/lps.html`,
works with two languages and two servers; `src/ide/` is this project's. Both talk only
to `/lpsapi`, the single address of §9, which keeps the arrangement honest:
everything either editor does can be done with `curl`, and so tested without an
editor.

**The libraries for drawings.** The 134 pictures come from OpenMoji (CC BY-SA 4.0),
game-icons.net (CC BY 3.0) and Material Symbols (Apache-2.0), chosen by counting the
predicates the examples actually use. The nineteen fills and the thirty-four
three-dimensional objects were made by this project, so they need no licence or
attribution and cannot disappear.

`display3d/2` is a separate declaration, not a second reading of `display/2`: some
properties that mean something in two dimensions would not show what the author
meant in three, and a program can have good reason to draw different things in the
two. The types are `box`, `sphere`, `cylinder`, `cone`, `plane`, `ground`,
`line`, `arrow` and `text`, with `camera` and `light` in the
`display3d(timeless, …)` background.

## 8. The assistant, inside

*Gives more information about §12 of the tour.*

The assistant is an agent loop in Prolog, modelled on LE2's. A key set on the server
takes precedence over one from the browser, so one person can set a key for all
users.

Its tools are the editor's operations, called in-process rather than over the
network:

- `analyse`: change the program from its written form into the internal form that
  the engine runs, and report the errors;
- `run`: run the program and give back the record;
- `explain`: the questions of §6 of the tour;
- `scene`: what the drawing clauses really made.

When a model asks "does this program translate?", it gets exactly the answer the
editor shows, because both make the same call.

The list of models comes from the suppliers themselves: at startup, `lps_models.pl`
reads each supplier's catalogue in the background, so a slow supplier cannot hold up
`./lps ide`, and a hand-kept table in `lps_llm.pl` is used when there is no
connection.

**The model does not write coordinates.** That is the whole design of *Animate in 2D*
and *Animate in 3D*. When the model wrote coordinates, the result was what you would
expect: plausible positions that overlapped, three animals in the same spot, a label
outside the picture. Models know that a goat stands on a river bank but are poor at
the arithmetic of a picture, and asking a model to check its own work does not
improve that arithmetic.

So the work is split in two.

  **First**, the model returns a *plan*: which containers there are, which things
  move between them, which fluent puts a thing in a container, and what each thing
  looks like.

  **Second**, `src/edges/lps_scene.pl` works out every position, laying the plan's
  boxes out one after another as a browser lays out a row of items on a page, so they
  cannot overlap. A constraint solver would be the right tool if the model supplied
  alignment constraints, but it does not, and asking it for them would hand the hard
  part back to the model.

Several diagramming systems divide the work the same way: describe the arrangement
first, compute the positions separately.

What lands in your file is ordinary Prolog (a table of positions, `lps_slot/4`, a
background, and one `display/2` rule per layer), so the program stays readable and
self-contained, and nothing calls the assistant while it runs. Every container shares
the *same* grid, so a thing keeps its column from one container to the next, which is
what makes the animation easy to follow; per-container layouts would lose it.

*Animate in 3D* used to ask the model for `display3d/2` clauses with coordinates,
which is precisely the task the plan exists to take away from the model, with one
more axis to get wrong; the results were everything at the origin, or a camera inside
a wall. Now both buttons ask for one plan, which `lps_scene.pl` draws twice.

**Nobody asks the model what the engine already knows.** The program *runs* before
the model plans, and `lps_scene_focus/3` reads three things from the record of that
run:

- which fluents make the states of the run different;
- which cycles must have a picture;
- which states the run goes back to.

The prompt carries all three, with the rule that the plan must cover each of them,
and a plan that misses one is sent back naming what is missing. The program itself
also says which fluents are *derived* and in what order the rules use things. The
model does only the part that needs a model: which fluent gets which shape, and what
each thing looks like.

In three dimensions, the pictures of *Split into scenes* are snapshots, each
re-rendered by a single drawing engine.

## 9. The web interface

*Gives more information about §13 of the tour.*

The web interface is **one address**, `POST /lpsapi`, and each request names the task
in its `operation` field (`GET /lpsapi/status` says what the server is). The server
can require a token, and accepts requests from pages served by other sites. There
are 70 operations (counted on 8 December 2026): `compile`, `session_new`, `observe`,
`step`, `run`, `state`, `fork`, `trace`, `dump`, `analyse`, `explain`, `timeline`,
`changes`, `scene`, `scene3d`, `automaton`, `example`, `list_examples`,
`readable_document`, `export`, `to_le`, `to_solidity`, `wasm_bundle`, and the
`live_*`, `play_*`, `le_*` and `assistant_*` families among them.

One address rather than many is a deliberate choice: one shape of `curl` command
drives the whole interface, and the two editors, the Minecraft bot and the
demonstration of §20 of the tour all talk to exactly the same thing.

The Model Context Protocol (MCP), the agreed way of giving tools to a language model,
has an address of its own, `/mcp`, and its own document:
[LPS over MCP](../api/mcp.md).

## 10. WebAssembly

*Gives more information about §14 of the tour.*

**Misc ▸ Deploy as WASM…** makes one page containing:

- swipl-wasm, which is SWI-Prolog compiled to WebAssembly;
- all of `src/core/` and `src/syntax/`, as Prolog text;
- your program.

The parts that touch the world (web requests, the assistant, sessions that keep
running, the connection to LE2) are not in the page, and could not be.

What the demonstration shows is simply that the remaining half loads, and it loads
because `tools/lint_core.pl` enforced the separation from the first milestone;
nothing was arranged specially for it. The whole editor can also be built as a static
site, with no server:
[deploy-vercel.md](https://github.com/LogicalContractsOrg/lps2/blob/main/docs/dev/deploy-vercel.md).

## 11. Logical English, inside

*Gives more information about §15 of the tour.*

The Logical English 2 (LE2) project turns Logical English into the LPS internal form
and runs the result on this engine. The contract between the two projects is
[`le-lps-interface.md`](https://github.com/LogicalContractsOrg/lps2/blob/main/docs/dev/le-lps-interface.md), which LE2 links to rather than
copies.

![Logical English on LPS2](../images/le2-lps.png)

The picture shows LE2's editor: an English program on the left, translated by LE2
and run by LPS2, and this project's timeline on the right. The two servers talk to
each other directly, which is why the web interface accepts requests from pages served
by other sites.

**LE2 loaded into LPS2.** LE2 provides one module, `le_service.pl`, which LPS2 loads
into itself (`LPS_LE2_LIB=/path/to/LogicalEnglish2`). Translating a document is then
an ordinary in-process call of about 0.2 seconds rather than the start of a second
program, which is what lets the editor translate a `.le` file at every keystroke
instead of only on request. Nothing in LPS2's build loads LE2, so LE2 stays optional;
without it, opening a `.le` file names the setting to give.

The editor builds the colouring for a `.le` tab at startup from LE2's own keyword
tables, not a copy, which would drift for every language but English as either side
changed. Completions come from the document's templates, each labelled with its role.

Whether LE2 gives the same result inside LPS2 as on its own is not left to hope:
`tools/m8a_test.pl` runs the programs of `examples/le/*.le` both ways and requires
equal terms (up to variable names), the same source information for each term, and
the same error messages.

**The internal form.** This is what LE2 makes from the bank transfer of §15 of the
tour:

```prolog
maxTime(10).
fluents([balance(A,B)]).
actions([transfer(A,B,C)]).
initial_state([balance(bob,0),balance(fariba,100)]).
observe([transfer(fariba,10,bob)],2).
updated(happens(transfer(A,B,C),D,E), balance(C,F), F-G, [G is F+B]).
updated(happens(transfer(A,B,C),D,E), balance(A,F), F-G, [G is F-B]).
reactive_rule([happens(transfer(fariba,A,bob),B,C), holds(balance(bob,D),C), D>=10],
              [happens(transfer(bob,10,fariba),C,E)]).
d_pre([happens(transfer(A,B,C),D,E), holds(balance(A,F),D), F<B]).
```

- `known as transfer` connects the English template to the name of the predicate.
- `when … then … becomes …` becomes `updated/4`, which an LPS author writes as
  `updates … to … in …`.
- `it must not be true that` becomes `d_pre/1`.
- `scenario one is` is `observe`.

**Each term remembers its source.** LE2 produces `t(Term, src(File,Line,Col,Kind))`,
and the `compile` operation accepts a matching list of sources, so each error comes
back with its file, line and column, and an error found in the internal form is
reported on the English line that produced it. `tools/m8a_test.pl` checks this in six
cases, among them "an error lands on the `.le` line it came from" and "a `.le` file
with no LE2 set up is refused, not guessed at".

A `.lps` file placed next to a `.le` file is translated together with it, which is
the way to add constructs the English cannot express.

**The other direction.** LE2's `le_lps_write.pl` writes the internal form back as
Logical English. 13 of the 15 test programs survive the round trip (English, internal
form, English again, internal form again) unchanged up to variable names; the other
two change for a known reason, because the English has no form for a fixed calendar
date. *Say it in English* is LE2's `nl_to_le`, reached through this project's
connection to the language models, so it uses the same keys and model as the
assistant.

## 12. PDDL, inside

*Gives more information about §16 of the tour.*

The plan sets one rule for every way in: **write the checker before the
translator**. Here that meant `pddl_plan_valid/4`, a separate checker that applies
PDDL's own meaning directly, written first. The test lists each plan's length beside
the shortest known length for the problem:

```
domain                 problem         steps   opt     validation
blocks-domain          blocks-p1       6       6       valid
blocks-domain          blocks-p2       10      10      valid
blocks-domain          blocks-p3       6       6       valid
gripper-domain         gripper-p1      15      11      valid
gripper-domain         gripper-p2      23      -       valid
hanoi-domain           hanoi-p2        3       3       valid
hanoi-domain           hanoi-p1        7       7       valid
elevator-domain        elevator-p1     7       7       valid
elevator-domain        elevator-p2     4       4       valid
rover-domain           rover-p1        3       3       valid
rover-domain           rover-p2        7       7       valid
lights-domain          lights-p1       6       6       valid
lights-domain          lights-p2       3       3       valid
logistics-domain       logistics-p1    …still searching…
```

*That was the table of September 2026. The table of 5 December 2026, after a review
of the planner (`docs/project/reviews/PlanningSpecialistReview.md`), is in
[PDDL and LPS](../integrations/pddl.md#how-plans-are-checked): all fourteen problems
get a correct plan, `gripper-p1` gets its shortest plan of 11 steps, and
`logistics-p1` gets a plan of 30 steps in about three minutes. The next two
paragraphs describe the state of September.*

The planner solved thirteen of the fourteen problems, the checker accepted all
thirteen plans, and twelve of them were as short as possible. (`lights` was added
later to test negative goals, goals with "or", quantifiers, conditional effects and
types; see [PDDL and LPS](../integrations/pddl.md).) Hanoi is useful evidence here,
because you can work out 2ⁿ − 1 yourself instead of looking it up.

Greedy best-first search found valid plans that were not the shortest: 15 steps on
`gripper-p1`, where the shortest known plan has 11, which is exactly how greedy
best-first search behaves. The logistics domain was worse, still searching after
forty minutes. Both are findings about the planner, not the translation, and finding
them is the point of a way in with an independent checker; LPS programs alone would
have shown neither.

**The written form.** **File ▸ Open** gives the written form of LPS, not the internal
form the translator makes:

```prolog
'pick-up'(A) from T1 to T2 terminates ontable(A).
false 'pick-up'(A) from T1 to T2, not clear(A) at T1.
```

`src/syntax/lps_surface_write.pl` does the reverse translation and checks itself on
every call: it reads back the text it wrote through the same reader the rest of the
system uses and compares the result term by term, allowing only variable names to
differ. If the round trip fails, the caller keeps the internal form and is told why,
because a translated program that means something other than what the translator
claims is worse than one that is hard to read.

`tools/surface_test.pl` makes that check on every translated example: on 8 December
2026 all 19 (five Drools rule files and fourteen PDDL problems) came back
unchanged. The check found two real defects, one of them a fluent in
`gripper-domain.pddl` called `at/2`, which is also the name of an operator.

## 13. Drools, inside

*Gives more information about §17 of the tour.*

`src/syntax/lps_drools.pl`, the Drools translator, is part of LPS2 and open source.
It reads DRL (`declare` types, `when`/`then` rules, `insert`, `retract`,
`modify(){}` and `not` patterns) and writes reactive rules and causal laws.

In LPS an action or an event is something that happens in the world, not an operation
on a store of facts, so the translator reads each rule as a statement about the world
that Drools's working memory describes. The readings are:

- Inserting a Fire is a fire starting (`fire_starts(Room)`), and deleting it is the
  fire ending.
- `modify(s) { setOn(true) }` is the sprinkler turning on
  (`sprinkler_turns_on(Room)`): a true-or-false field is a state of its own.
- A change to any other field is that field taking its new value
  (`order_state_becomes(Id, shipped)`), which is `updated/4`, LPS's
  `updates … to … in …`.
- A rule that only inserts gets a guard requiring that the inserted fact is not yet
  true, because Drools fires such a rule once where LPS would fire it every cycle.
- A field to which every fact gives the same value, such as the name of an alarm, is
  dropped.
- A `fire-alarm.wording` file next to the DRL file supplies the words and names a
  person would choose (`alarm_goes_on`).

Where Drools and LPS disagree, the translator says so rather than guessing. `salience`
is Drools's way of deciding which rule wins, and LPS has none, because it decides by
constraint, not by priority. This engine cannot evaluate a Java expression in a
rule's conclusion, so the rule performs the external action `java_leaf(Rule)`
instead. (It can evaluate a simple field read, such as `$p.getName()`, and arithmetic
on such values; for other expressions the translator drops the change, and never
substitutes an invented constant.) Both are reported as warnings, as is every rule
attribute without an LPS equivalent, such as `agenda-group` or a timer. `no-loop`
becomes a condition, and `enabled false` removes its rule. A condition the translator
cannot translate (`eval`, `forall`, `collect`) removes the rule with a warning,
rather than being read as something else.

The parts that LPS also has are read as themselves:

- `or` between patterns becomes one rule per alternative, as Drools itself makes one
  subrule per alternative.
- `accumulate` becomes an aggregate over the state, for example a total or a count.
- `insertLogical` is a fact that is true only while the facts that support it are
  true. It becomes an intensional fluent.

`tools/drools_test.pl` runs eighteen rule sets against their expected behaviour, and
checks the readings of eleven of them; on 8 December 2026 all eighteen passed and all
eleven readings were as expected. Eight of the eighteen are the example rule bases,
and each of the other ten tests one construct. The three newest examples are a
traffic light as a state machine, insurance eligibility and order shipping. An
example must find a defect before it joins the tests, and order shipping found one:
in `retract(o)`, where `o` is a variable bound by a pattern, the translator made an
action named after the variable itself, which stopped no fluent, so the rule fired
again and again and the fact never went away.

## 14. Minecraft: running the example

*Gives more information about §21 of the tour.*

**The two rates differ on purpose.** The game world moves in steps of 50
milliseconds, twenty a second, while the LPS session does two cycles a second by
default (`--cycle-ms` changes it). Tying the two together would make the engine's
rate a property of the game rather than of the agent. Whatever needs a reaction
faster than one cycle (falling, drowning, a creeper two blocks away) belongs to the
controlling layer, which already handles some of it.

| layer | what runs there | rate |
|---|---|---|
| **controller** | mineflayer and its path-finder: it walks, jumps, swings, prevents collisions, follows a path | 20 steps a second |
| **supervisor** | an LPS session: goals that stay in force, constraints, plans, explanations | 2 cycles a second by default |

The bot connects to **flying-squid**, a Minecraft server written in JavaScript, with
no sign-in to any service:

```sh
cd examples/agents/minecraft
node world.mjs &                # a local server on port 25565
node bot.mjs --program safety.le
```

```
[bot] spawned
[lps] safety.le running as live3, one cycle every 500 ms
[lps→bot] place_torch
[lps→bot] place_torch
```

`prismarine-viewer` draws the map on the server, not in the browser, so it needs the
native `canvas` module. On macOS, Windows and common Linux systems npm downloads a
prebuilt copy; elsewhere the module needs Cairo and Pango, and
`examples/agents/minecraft/DETAILS.md` lists the packages to install. The bot loads
the viewer only on request, so a machine without it still runs the agent, just
without the picture.

## 15. Industrial control: the named tools

*Gives more information about §22 of the tour.*

Part V of the plan names the tools for a demonstration:

- IEC 61131-3 Structured Text, as the language LPS2 will write;
- MATIEC, to compile Structured Text into C;
- Beremiz, as the editor;
- OpenPLC, a programmable logic controller in software, to run the result.

With the tools named, the first work in that direction starts from a known target
rather than a survey. No code exists for any of it yet.

## 16. Deploying it

The packaged image is built in two stages: Node.js builds the editor from `ui/` into
`src/ide/dist/`, then SWI-Prolog serves the engine, the web interface and the editor
on one port. The running image does not contain Node.js.

`fly.toml` and `buildPush.sh` deploy the image. [`deploy.md`](https://github.com/LogicalContractsOrg/lps2/blob/main/docs/dev/deploy.md)
explains how to run LPS2 alongside LE2; since one browser must reach both servers,
the cross-origin settings must be right.

`LPS_TOKEN` sets a token that every request must carry, for a private server; a
public server runs without one and relies on the sandbox, the time limit of each
operation and a budget for each client. `LPS_ORIGIN` limits which other sites may
call the web interface. The server reads the five suppliers' keys from its own
settings, and a key set there takes precedence over one from a browser.

## 17. How it was built, and what that cost

Six practices did most of the work, and any other project can use them.

**Compare with the old engine first, and accept nothing else until the comparison
passes.** The first work was the tests, not code:

1. Run *LPS1* on all of its own examples.
2. Sort each example by whether its recorded run stays the same after the changes on
   purpose.
3. Write down the numbers.

No other work started until the new engine reproduced those runs.

That order is uncomfortable, with weeks of nothing to show, but because of it nobody
ever had to ask whether a new feature had broken the meaning of the language.

**Write down what the old code chooses.** A recorded run captures *the choice that
the 2021 engine made by accident*, and reproducing that choice without naming it is
copying without understanding. That is why `selection-spec.md` exists, with its
twenty numbered points, each marked load-bearing or incidental; five of them, SP16
to SP20, were found when the new engine failed a test.

**Write the checker before the translator.** For PDDL a separate plan checker came
first; for Drools, the expected behaviour of each rule set. If the only check on a
translator is "the result looks like PDDL", nothing is checking the translator.

**Let a program enforce the system's architecture.** `tools/lint_core.pl` is run
before each change is committed, so nobody has to remember to keep the engine free
of everything else, and a change that broke the rule would fail it. Because of that
rule, moving the engine to WebAssembly took one day rather than a new version of the
engine.

**Never guess when you can report.** Without LE2 installed, a `.le` file is refused
rather than approximated; `salience` in a Drools file becomes a warning; and when
the record does not support an explanation, the explanation says so.

**Take the pictures from the running system.** `tools/doc_shots.cjs` takes the
pictures of the tour and the tutorial from a live server, and fails if the browser
reports an error or a request fails. Photographing the panes for the tour meant
looking at them closely, which found three real defects in the interface:
overlapping labels on the timeline, a state diagram cut off at the edge, and a scene
from the previous program left on the screen.

The last of the six practices holds generally: **writing the documentation is a
test**. Writing §20 of the tour found a defect: `app.log`, unquoted, was read as a
compound term rather than an atom, so the demonstration reported a success that never
happened.

## 18. Known gaps, in detail

*Gives more information about §23 of the tour.*

- **The 2D canvas follows the theme's colours, but LPS1's programs do not know
  that.** Some expected a white background: `burning.pl`, for example, sets black
  text with `fillColor:black`, which is hard to read on the dark background. A
  program cannot state its own background, and adding a way to do so would be a
  change to the language, not a repair of the drawing; change the theme instead.
- **`prospectiveGoat2` is 2.4 times slower than LPS1** (§3). All the other programs
  are faster.
- **The planner is slow on large PDDL problems.** Since 5 December 2026 all fourteen
  PDDL problems get a correct plan, and the twelve whose shortest plan is known get
  that plan, but `logistics-p1` takes about three minutes with greedy search, where a
  planner built for PDDL takes under a second (§12), because the planner computes its
  scores with LPS's general engine.
- **Ways in that nobody tried**: Jason, DECLARE/BPMN, behaviour trees.
- **Industrial control** is only a plan on paper (§15).
- **`conformance_report.md`** holds LPS1's own numbers. The project keeps the report
  but not the results file it came from, and regenerating it needs a full run of
  LPS1, about 35 minutes.
