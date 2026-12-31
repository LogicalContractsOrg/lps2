# LPS2 — a summary in two pages

*Kind: overview · Audience: newcomers · Status: current (checked 2026-12-08)*

LPS2 is a new engine (the part of the system that runs a program) for programs in
LPS, the Logic Production System, written in SWI-Prolog, a widely used Prolog
system. It comes with the tools you need to write and run LPS programs: a command
line, an editor that runs in a web browser, diagrams, animation and explanations.
You can write a program in LPS's own notation or in Logical English, which is
ordinary English written in fixed sentence patterns.

A finished program can also leave the system in two forms: as a page that you open
in a browser, or as a Solidity contract, the kind of smart contract that runs on a
blockchain.

LPS, designed by Robert Kowalski and Fariba Sadri, is a language for programs that
act over time. A program is written with five kinds of thing:

- **fluents**: facts that are true for an interval of time;
- **events** and **actions**: things that happen between two time points;
- **causal laws**: laws that say which fluents an event starts and which fluents
  it stops;
- **reactive rules**: rules of the form *if this happens, then do that*;
- **integrity constraints**: constraints that say what must never be true.

LPS2 was built from a written description of what the language must do, not by
copying the earlier program line by line. Where the earlier engine made a decision
that no document recorded, the developers found it by watching that engine, and
wrote it down before anybody put it into the new one (see
[Checking the two engines agree](#checking-the-two-engines-agree) below).

![The LPS2 editor](../images/ide-overview.png)

## Does it behave like the earlier engine?

This document calls the earlier engine **LPS1**. LPS1 comes with 108 recorded test
runs, each of which lists, cycle by cycle, which fluents were true, which events
happened and which composite events the engine recognised. A cycle is one round of
the engine's work, in which it takes in what happened, works out what follows,
decides, and acts.

LPS2 reproduces **99 of those 108 recordings exactly**. The other nine recordings
are out of date: each was made before the last change to LPS1's behaviour, and
`conformance/adjudicated.pl` gives the evidence for each. When the two engines are
run side by side on those nine programs, they agree. There is no case in which the
engines differ for a reason nobody knows.

"Exactly" is a high standard. LPS2 must take the same actions in the same cycles,
described by the same terms (a term is one piece of Prolog, such as
`transfer(bob, fariba, 10)`); only the names of variables may differ. That is much
more than "the examples still give sensible answers".

Each test is also run three more times, each with a deliberate change that must
not alter the result: once with the program's rules and facts in reverse order,
once with its starting facts in reverse order, and once with the engine taking new
goals from the front of its waiting list instead of the back. No result changes. The
comparison uses LPS1's own order of trying the goals, which is an option of LPS2: in
LPS2's usual order, the order of the file, 11 of the 99 runs come out differently.

In the median run, LPS2 takes about **0.4 times** LPS1's clock time and between a
third and a half of its memory (measured with `tools/compare_engines.pl`).

## What LPS2 has that LPS1 did not

| | LPS1 | LPS2 |
|---|---|---|
| **planning** | goal reduction | `achieve`, with one of three searches: breadth-first (each short plan before a longer plan), greedy best-first (always the step that looks best) or A\* (the shortest plan, guided by an estimate). The engine selects the search that is better for the problem, without an instruction. The engine can do more than one action in one cycle. When a plan fails, the engine makes a new plan |
| **explanation** | — | each run keeps a record of how the engine reached each conclusion, and you can ask five kinds of question about it. *Why not* distinguishes seven reasons, among them a request that a constraint refused, and says so when none of them applies |
| **trying something out** | — | you can copy a session (one run of a program, with everything that has happened in it so far), and the copy then continues on its own. A copy takes about 5 microseconds, whatever the session's size |
| **running without end** | yes | and now events can arrive over the network while the program runs, each channel carrying only some events; the engine keeps a limited amount of history, and a mouse click can be an event |
| **animation** | paper.js, inside SWISH | Konva in two dimensions, which draws everything LPS1 could draw; three.js in three dimensions, controlled by `display3d/2`; a library of small pictures kept on the same machine |
| **editor** | SWISH | Monaco: several files open at once, one set of colour rules for both LPS and Prolog, errors shown in the text itself, and explanations shown where the thing they explain is |
| **assistant** | — | a language model (a program that answers questions in ordinary English) that can read the program and answer questions about it, using the editor's operations as its tools |
| **input languages** | LPS syntax | and Logical English, PDDL, Drools and Inform 7 |
| **ways to run it** | a SWISH server | a command line; one web address that other programs can call; a packaged image ready to run on a server; WebAssembly, which needs no server; and a Solidity contract, for a program that can be written as one |

## How it is put together

LPS2 is about 25,000 lines of SWI-Prolog, not counting comments and blank lines,
in three layers.

- `src/core/` is the engine, the part that runs a program.
- `src/syntax/` changes the languages that people write into the form that the
  engine runs, and back again.
- `src/edges/` contains all the parts that touch the outside world: files, the
  command line, requests over the web, language models, and other parts.

One rule is checked by a program, `tools/lint_core.pl`, which the developers run
before each change is committed, so that nobody has to remember it: **nothing in
`src/core/` may do two things at the same time, open a connection to another
machine, read the clock, read or write a file, use random values, or call code in
the C language.**

That one rule gives three benefits, each of which would be hard to get on purpose.
A copy of a session costs almost nothing, because a session is an ordinary piece of
Prolog that nothing changes. Running a program again gives the same result, because
the engine takes the time from the cycle number, not from the computer's clock. And
the whole engine can be compiled into WebAssembly, a form of program that a web
browser can run, because it asks for nothing a browser cannot give.

## Checking the two engines agree

Before anybody wrote a line of the new engine, the developers wrote down LPS1's
choices as numbered rules, in `docs/dev/semantics/selection-spec.md`. Each rule
names a point where the engine has more than one option and says which one it
takes; one, for example, gives the order in which the engine tries the actions it
is considering.

LPS1 recorded none of these twenty rules anywhere. The developers found fifteen of
them in LPS1's code, and the other five only when LPS2, once built, behaved
differently. Those five come from the Prolog system under LPS1, not from the method
itself.

## Programs written in other languages

**Logical English** is the second way to write a program. A document that declares
`the target language is: lps.` reads as ordinary English (*when a sender transfers
an amount to a recipient then …*, *it must not be true that …*, *scenario one is:
…*) and becomes the same internal form, the shape the engine runs, as LPS's own
notation. Nobody writes the internal form by hand.

The program that reads the English and works out what each sentence says belongs to
a separate project, Logical English 2 (LE2), which LPS2 loads and runs inside
itself. A written agreement, now at version 3, governs what the two projects pass to
each other ([`le-lps-interface.md`](https://github.com/LogicalContractsOrg/lps2/blob/main/docs/dev/le-lps-interface.md)), and
[`le-for-lps.md`](../reference/le-for-lps.md) describes the language one construct
at a time. Each term keeps a record of the sentence it came from, so errors and
explanations point to the English. A document with no LPS meaning is refused as a
whole rather than half translated. When a document translates, the editor can also
make its **legal view**: a Logical English program with no time in it, which shows
who may do what, and with which effect.

**Interactive fiction.** A text adventure, a game you play by typing commands, is a
session that runs without end, to which the player sends events through a channel
of their own. `examples/if/` holds a Logical English library of rooms, things, doors
and people, and stories that use it: test cases of Inform 7, checked against the
transcripts that Inform makes, and *Alice in Wonderland*. A player's command is a
*try*, not an order, and when a precondition refuses it, the engine's reason becomes
the message on the screen. You can copy a game in the middle and compare the two
copies.

**PDDL** and **Drools** come in through the same door. In PDDL (Planning Domain
Definition Language), the usual language for planning problems, a precondition
becomes a constraint, an effect a causal law, and the goal `achieve`. In Drools, a
widely used business rules system, a rule becomes a reactive rule, and a change to
the facts becomes an event with its causal law. Where Drools has something LPS does
not, such as `salience` or a condition written in Java, the translator reports the
difference instead of guessing.

**Migration twins.** `examples/migration/` holds programs of other systems, among
them Solidity contracts (OpenZeppelin's ERC-20, Ownable and Pausable, Circle's
FiatToken), Daml templates, Drools examples, Epilog games, L4 contracts and Ponens
policies, each written again as Logical English for LPS by LE2's open-source
translators. These rewritten programs, called *twins*, sit next to their originals;
they run here, explain themselves, and have legal views.

**And out again.** *Deploy as Solidity* writes a program as a smart contract: fluents
become the contract's stored state, actions its functions, and preconditions the
checks that refuse a transaction. You can open the result in the Remix editor. A
program with no direct translation, such as one with a reactive rule, is refused
with the reasons. The contracts written from the Solidity twins compile, and each,
replayed with its program's scenario on an Ethereum Virtual Machine (EVM, the
machine such contracts run on), ends in the same state as LPS2's run.

## Using LPS as the safe part of an agent

An agent is a program that decides by itself what to do next, and when a language
model does the deciding, the agent can do things its designer did not intend. Part
II of the development plan asks whether an LPS program can be the part of such an
agent that decides what is permitted, leaving the language model only the jobs where
a mistake can be corrected.

`examples/agents/llm/` is a working demonstration. The model's only job is to
understand what a person said, by turning an English sentence into an event. The
fluent that authorises a destructive action can be started only by a causal law,
and that causal law only by an event the model cannot send; the engine, not the
model, checks the constraint that stops the action. The demonstration stays correct
with a deliberately weak model and with a model told to lie, because the limit lies
in how the parts are connected.

`examples/agents/minecraft/` uses the same arrangement in a game. An ordinary
software library plays Minecraft at twenty steps a second, and an LPS session above
it, running by default at two cycles a second, decides what to do. Each instruction
from the session is checked against the program's constraints before the library
receives it.

## Deploying it

One running copy of SWI-Prolog serves the engine, the editor and, when LE2 is loaded,
Logical English, all on one port (one numbered door on the machine). The packaged
image of the full system does not contain Node.js, which you need to build the
editor but not to run it. A server that runs programs from strangers checks their
Prolog in a sandbox, a closed area where a program cannot cause damage, and limits
the time of each operation and the use of each client. A private server can also ask
every caller for a token, a secret word. `docs/dev/deploy.md` explains how to run
the system on fly.io.

## Where to start

```sh
./lps run examples/start/goat_declarative.pl     # the wolf, goat and cabbage puzzle
cd ui && npm install && npm run build      # build the editor, once
./lps ide                                  # start the server on port 3060
                                           #   /      the examples and the documents
                                           #   /ide   the editor
```

- [`glossary.md`](../reference/glossary.md): the definition of each term in these
  documents.
- [`lps-tutorial.md`](../tutorials/lps-tutorial.md): how to write LPS programs,
  starting with a program of two lines.
- [`ide.md`](../guide/ide.md): how to use the editor, with a "how do I …" section.
- [`introducing-lps2.md`](introducing-lps2.md): a longer tour, with pictures from
  the running system.
- [`lps.md`](../reference/lps.md): the reference, construct by construct, and
  [`le-for-lps.md`](../reference/le-for-lps.md), the same reference in Logical
  English.
- [`inform-users.md`](../tutorials/inform-users.md): interactive fiction on LPS.
- [`plan-of-record.md`](https://github.com/LogicalContractsOrg/lps2/blob/main/docs/project/plan-of-record.md): the development plan, the
  one place where the state of the project is recorded.
