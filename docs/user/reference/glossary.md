# Glossary

*Kind: reference · Audience: readers of the LPS2 documents · Status: current (checked 2026-12-08)*

This glossary defines each term of the LPS2 documents that is not ordinary
English. The terms are grouped by subject rather than in alphabetical order,
because the terms of a group explain each other; an alphabetical index is at the
end.

---

## The language

**LPS** — Logic Production System, the language of Robert Kowalski and Fariba
Sadri. An LPS program says what is true at which time, what happens from one
time to the next, what must be made true and what must never be true.

**LPS1** — in these documents, the earlier implementation of LPS, begun in
2015 and kept here in `legacy_lps1/`. **LPS2** is this implementation.

**Fluent** — a fact that is true during an interval of time: it starts to be
true and can stop being true. You write a fluent as `light(on)`, and ask about it
with `light(on) at T`.

**Extensional fluent** — a fluent that the engine stores. An extensional fluent
is true because something started it and nothing stopped it after that.

**Intensional fluent** — a fluent that the engine calculates from the state each
time you ask about it. The engine does not store it, so it never starts and never
stops.

**External fluent** — a fluent that the engine finds by calling an ordinary
Prolog predicate, without looking in the state.

**Event** — something that happens from one instant to the next and comes from
outside the program.

**Action** — something that happens from one instant to the next because the
program itself chose to do it.

**Composite event** — an event that is a sequence of other events, so that one
name stands for many occurrences. It is LPS's equivalent of a subroutine: a
named part of a program that other parts use by its name.

**Causal law** — a sentence that says which fluents an event starts and which it
stops. You write it with `initiates`, `terminates` or `updates`.

**Reactive rule** — a sentence of the form *if this is true and this happens,
then make that true*. Its conclusion is a goal that stays, not a trigger that
fires once: the engine keeps trying to make the goal true until it succeeds or
becomes impossible.

**Integrity constraint**, **denial**, **`false` sentence** — three names for a
sentence that says that a combination of conditions must never hold. When the
combination includes an action, the sentence prevents that action, and it is
also called a **precondition**.

**Timeless clause** — an ordinary Prolog clause in an LPS program. It has no
relation to time: it says what something *means*, not what happens.

**Observation** — an event that comes into the program from outside, either
from a script in the program itself (`observe`) or sent through the network to a
running session.

**Scenario** — the observations that a program writes for itself in a script:
the events, with their times, that a run receives. In Logical English a scenario
is `scenario one is:` followed by events with times; in the written form it is a
set of `observe` facts.

**Refused** — said of an observed event, or a *call*, that a precondition
stopped because its conditions were true in the state when the event came in.
The event did not happen, and neither did the other events observed for that
cycle. The engine records the refusal: `why_not` answers
`refused_by_constraint`, and the timeline shows the event struck through. In a
model of a contract, a refused call is a call that reverts. The documents also
use the word in its ordinary meaning, for a translation that the system does not
make (a Logical English document with no LPS meaning, a program with no
Solidity translation), and for an event that a session discards because its
channel cannot carry it.

**Default** — the value of a fluent for a key that has no stored value. You
declare it with `defaults([balance(_, 0)])`, or with `; 0 by default` in Logical
English. The engine never stores a default; the declaration is new in LPS2, and
LPS1 does not have it.

**State** — the set of fluents that are true at one instant.

**Cycle** — one turn of the engine's loop. In each cycle the engine takes in the
events and applies their effects, starts the rules whose conditions are now
true, works on each goal (the goals from earlier cycles first), and selects the
actions that no constraint prevents, delaying the others. An action selected in
cycle T happens from T to T+1. The order of the steps is in
[`lps.md` §13a](lps.md#13a-how-a-program-runs-step-by-step).

**Rule instance** — one way in which the antecedent (the "if" part) of a
reactive rule is true. With two persons waiting, the rule
`if waiting(P) at T then …` has two rule instances in that cycle, and each makes
its own goal.

**Goal** — something that the engine must make true: the consequent (the "then"
part) of a rule instance, with the values that the antecedent found. The engine
keeps a goal from cycle to cycle until it is true or fails, even if the
antecedent stops being true, and works on the goals of earlier cycles before
those it made in the current one.

**Waiting goal** — a goal that cannot continue in this cycle, because its next
condition is not true yet, because its next action starts later, or because a
constraint prevents the next action now and the goal's times let it happen in a
later cycle. The engine tries a waiting goal again in each cycle. A goal that is
still waiting at the end of the run is not an error.

**Choosing an action** (developers say *committing*) — the moment when the
engine fixes that an action will happen from this cycle to the next. The engine
chooses an action as soon as the action's times allow it, unless a precondition
prevents it; the precondition looks at the state, the observed events, and the
actions already chosen for the same step.

**Failure** (of a run) — the end of a run in which the engine could no longer
make true a goal that a reactive rule made: the goal's action had a fixed time
and a constraint prevented it, or the goal's deadline passed, or every way of
making the goal true failed. The editor and the command line show `failure`.

**Instant**, **time** — a cycle number. Time in LPS is 1, 2, 3, and so on.

**Trace** — the record of a run: which fluents were true in which cycles, which
events happened, and which composite events the engine found.

---

## Ways of writing an LPS program

**Written form** — the text that you type into a `.lps` or `.pl` file, which
other documents call the *external syntax* or *surface syntax*. Such a file is a
Prolog file, which the system reads with the LPS operators declared.

**Internal form** — the form into which the system turns the written form before
the engine runs the program; other documents call it the *internal syntax*. It is
a set of Prolog facts (`reactive_rule/2`, `initiated/3`, `l_events/2`,
`l_int/2`, `l_timeless/2` and others), and files that hold it end in `_.P` or
`.lpsw`.

**Translator** — the program that turns the written form into the internal form.
LPS1's translator is called `psyntax`; LPS2's is in `src/syntax/`. The translators
of other systems are described under **Door** and **Twin**.

**Logical English** — a controlled English notation: English restricted to a
fixed set of sentence patterns. It is developed in a separate project, and LPS2
turns it into the same internal form. Logical English files end in `.le`.
**LE2** (Logical English 2) is the implementation of Logical English that LPS2
works with.

**PDDL** — the Planning Domain Definition Language of the international planning
competitions. LPS2 can translate PDDL and run it.

**Drools** — a rule engine for business rules, of the Apache KIE (incubating)
project. LPS2 can translate a part of its rule language, DRL.

**Door** — a way in for a program written in another notation, such as a PDDL
domain and problem or a Drools rule file. When you open such a program, LPS2
translates it into the internal form, and it then runs, and is explained, like
any other program. The PDDL examples are in `examples/planning/` and the Drools
examples in `examples/migration/drools/drl/`.

**Companion file** — the `.lps` file of the same name next to a `.le` document
(for example `badlight.le` and `badlight.lps`). The two files are one program,
translated together with the `.le` document first; the companion file holds the
parts that are not English, such as `display/2` clauses and Prolog helpers.

**LE2 ↔ LPS2 interface** — the written agreement between the two projects about
what passes from one to the other: text in the internal form, and a list that
says which sentence each term came from. The agreement has a version number
(version 3 added `defaults/1`) and is in
[`docs/dev/le-lps-interface.md`](https://github.com/LogicalContractsOrg/lps2/blob/main/docs/dev/le-lps-interface.md).

**Twin**, or **migration twin** — a program of another system (a Solidity
contract, a Daml template, a set of Drools rules) written again as a Logical
English for LPS program by one of LE2's translators, so that it runs, and is
explained, here. LPS2's twins are in `examples/migration/`, one folder for each
source system, with the originals in `sources/`. Defined in full in
[the ideas you will meet](https://le2.logicalcontracts.com/docs/user/integrations/index.md#the-ideas-you-will-meet).

**Ledger** — the record of a translation, kept beside a twin as
`<name>.ledger.md`: one row for each element of the source, with its verdict
(*encoded*, *approximated* or *residue*). See
[the ideas you will meet](https://le2.logicalcontracts.com/docs/user/integrations/index.md#the-ideas-you-will-meet).

**Residue block** — the place in a twin where an element of the source that was
not translated is kept, word for word, as comments between `% RESIDUE` lines.
See [the ideas you will meet](https://le2.logicalcontracts.com/docs/user/integrations/index.md#the-ideas-you-will-meet).

**Pending expected answer** — an expected result of a source test that a twin
does not check yet, kept in its scenario as a comment with the reason, and
counted neither as an agreement nor as a difference. See
[the ideas you will meet](https://le2.logicalcontracts.com/docs/user/integrations/index.md#the-ideas-you-will-meet).

**Legal view** — a timeless Logical English program that the system calculates
from a Logical English for LPS document and from its run. It has one rule for
each action, saying who may do it and when; one rule for each causal law, saying
what the law changes; and a scenario for the state before each call of the
document's scenario. LE2's editor answers its queries, not this engine. In the
editor, select **View ▸ Legal view: who may do what (Logical English)**.

**Interactive fiction** — a text adventure: a world that receives a typed
command at each turn. On LPS, a work of interactive fiction is a Logical English
program that includes the library in `examples/if/`.

**Story** — a Logical English document that includes the interactive-fiction
library (`includes these resources: world`). You can play a story.

---

## Checking that LPS2 behaves like LPS1

**Recorded run** — a file that records what LPS1 did on one program, cycle by
cycle; other documents call it a **golden** or a **golden trace**. The
conformance corpus has 108 of them, in `legacy_lps1/`, and their names end in
`.lpst`.

**Reproduces exactly** — said of LPS2 when it makes the same fluents, events and
composite events as the recorded run, in the same cycles and described by the
same terms. Only the names of variables and the order within a cycle may
differ; any other difference counts.

**Trace equivalence** — the property that the previous entry describes. It is
weaker than a proof that the two engines mean the same thing, but much stronger
than a check that the examples still give sensible answers.

**Out-of-date recording** — a recorded run made before the last change to LPS1's
behaviour, so that LPS1 itself no longer gives the same result; other documents
call it a **stale golden**. Nine of the 108 recordings are out of date, and
`conformance/adjudicated.pl` gives the reason for each.

**Running the engines side by side** (`--engine cross`) — running LPS1 and LPS2
on the same program and comparing their results with each other rather than with
the recording. When a recording is out of date, only this direct comparison
means anything.

**Perturbation** — a deliberate change to something that must not change the
result. There are three: reversing the order of the clauses, reversing the
initial state, and reversing the order in which the engine takes goals from its
queue. The harness runs each test under each perturbation, so that an answer
that depends on an accident is found.

**The harness** — the program in `conformance/` that runs all of these checks.

---

## How this implementation is organised

**`src/core/`** — the engine. Nothing in it may use threads (several things
running at the same time), network connections, the clock, files, random values
or code in the C language, and `tools/lint_core.pl` checks that nothing does.

**`src/syntax/`** — the translation between the written forms and the internal
form.

**`src/edges/`** — all the parts that communicate with the outside world: files,
the command line, HTTP, language models, and sessions that run continuously.

**Session** — one run of one program. A session is an ordinary Prolog term that
nothing changes, so copying it is one step whatever its size, which makes it
cheap to ask "what will happen if".

**Milestone**, written **M0** to **M20** — a numbered work item of the
development plan, `docs/project/plan-of-record.md`. The numbers appear in
comments in the source and in the plan, and are only a filing system.

**§I.3**, **§II.4**, and similar — a section of the same plan: the part's Roman
numeral, then the section number.

---

## Running and drawing

**Continuously running session** — a run that does not stop at `maxTime`, but
does its cycles in real time and accepts events while it runs. Other documents
call it a **perpetual session** or a **live session**. You start it with
`./lps live` or from the editor's *Live* panel.

**Channel** — a name for the events that come into a continuously running
session, with a list of the event predicates that it can carry. The session
discards an event that is not on its channel's list, and says so.

**Fork** — a copy of a session that runs forward separately from the original.
Because nothing changes a session, a fork costs the same whatever the session's
size.

**Play** — running a story as a game, with `./lps play` or the editor's *Play*
panel. The engine matches what you type against the story's command templates.
*why* asks why the last turn had its result; you can fork a game, and *diff*
shows what happened in one game and not in the other.

**`display/2`** — the declaration in which a program says how its fluents and
events are drawn. `display3d/2` is the same idea in three dimensions.

**Timeline** — the diagram of which fluents were true in which cycles and which
events and actions happened. A fluent is a horizontal bar; an event is an amber
dot and an action a green dot, each in its own row.

**State-transition diagram** — the diagram of the states that a program went
through, and of the events that moved the program from one state to the next.
The editor shows it as **Automaton**. LPS1 made the same picture with `godfa/1`.

**Explanation** — the answer to *why did this happen* or *why did this not
happen*, which the engine builds from its record of how it reached each
conclusion.

---

## Software terms used in these documents

**Monaco** — the text editor in the browser, the same software that Visual Studio
Code uses.

**Konva** — the software library that draws the two-dimensional animation.

**three.js** — the software library that draws the three-dimensional animation.

**esbuild** — the tool that bundles the editor's source files into the few files
that the server sends to the browser.

**WebAssembly**, abbreviated **WASM** — a form of program that runs in a browser.
LPS2's engine is compiled into WebAssembly, so a program can run with no
server.

**Deploy as WASM** — the editor's menu item **Misc ▸ Deploy as WASM…**, which
makes one self-contained web page, also called the **WASM bundle** or the
**standalone page**. The page holds the program and the engine's sources, and
runs the program in a browser and shows its trace with no LPS2 server. It loads
SWI-Prolog's WebAssembly runtime (the software that runs Prolog in a browser)
from the place it was itself loaded from. It contains only the engine and the
translator of the written form: no live sessions, no assistant and no Logical
English.

**Deploy as Solidity** — the editor's menu item **Misc ▸ Deploy as Solidity…**,
and the command `./lps solidity`, which write the program as a Solidity smart
contract: the fluents become state, the actions functions, and the preconditions
reverts. The editor can then open the contract in **Remix IDE**, a public
integrated development environment (IDE: an editor and its tools together) for
Solidity that runs in a browser, where you can put the contract on a test chain.
A program with no direct translation, for example one with a reactive rule,
with planning or with its own Prolog, is refused with the reasons; no
approximate translation is made.

**Export to another system** — the editor's menu item **Misc ▸ Export to another
system…**, which writes a Logical English document in another system's format,
using one of the exporters of the LE2 installation.

**Sandbox** — the check that a server makes on the Prolog in a program it
receives, refusing any part of that Prolog that could reach the computer. It is
on by default on the server and off on the command line.

**Container image** — a packaged copy of the full system, with SWI-Prolog, that
you can run on another computer without installing anything.

**Endpoint** — a web address that accepts requests. Every operation of the
editor goes to one endpoint, `POST /lpsapi`, and names the operation in a field
of the request rather than at an address of its own. Language-model clients that
use the Model Context Protocol (MCP) have a second endpoint, `/mcp`.

**Assistant** — the editor's panel where a language model answers questions
about the program and can also change it, using the editor's operations as its
tools.

**Language model**, sometimes **LLM** (large language model) — a system, such as
Claude or GPT, that writes text in response to text. LPS2 uses one only where you
can recover from its mistakes: to answer questions about a program, to translate
an English sentence into an event term, and to propose how to draw a program.

**Token** — the unit in which a language model measures text, about
three-quarters of a word. A model's **context window** is the number of tokens it
can receive at one time.

---

## Alphabetical index

Action · Assistant · Automaton · Causal law · Channel · Choosing an action · Companion file ·
Composite event · Container image · Context window · Continuously running
session · Cycle · Default · Denial · Deploy as Solidity · Deploy as WASM ·
`display/2` · Door · Drools · Endpoint · esbuild · Event · Explanation · Export
to another system · Extensional fluent · External fluent · `false` sentence · Failure ·
Fluent · Fork · Goal · Golden · Harness · Instant · Integrity constraint · Intensional
fluent · Interactive fiction · Internal form · Konva · Language model · LE2 ·
LE2 ↔ LPS2 interface · Ledger · Legal view · Live session · Logical English · LPS · LPS1
· LPS2 · Migration twin · Milestone · Monaco · Observation · PDDL · Pending expected
answer · Perpetual session · Perturbation · Play · Precondition · Reactive rule · Recorded run ·
Refused · Remix IDE · Residue block · Rule instance · Sandbox · Scenario · Session · Stale golden · Standalone page · State ·
State-transition diagram · Story · three.js · Time · Timeless clause · Timeline
· Token · Trace · Trace equivalence · Translator · Twin · Waiting goal · WASM · WASM bundle ·
WebAssembly · Written form
