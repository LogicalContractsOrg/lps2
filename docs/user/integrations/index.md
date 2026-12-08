# Other systems and LPS

*Kind: map of the integrations · Audience: LPS2 users, and users of another system looking for its guide · Status: current (checked 2026-12-08)*

LPS2 opens the programs of several other systems as LPS programs, and writes an
LPS program in the format of some of them. LPS, the Logic Production System, is a
language for programs that act over time: contracts, games, plans, processes. Every
translation follows fixed rules, so the same file always gives the same program, and
none of them uses a language model. Each one reports what it could not translate.
This page shows which systems LPS2 reads and writes, in which direction, and what the
menus of the editor do with them; each system has its own guide, linked from the
table below. [The Migration Gallery](gallery.md) says how each translation was
checked, and with what result.

Four translators are part of LPS2 itself. Three read another system's files: PDDL
planning domains, Drools rule files (DRL) and Inform 7 stories. The fourth writes
a program as a Solidity contract (**Misc ▸ Deploy as Solidity…**). The Inform 7
reader writes its story in Logical English, so running the story needs LE2 too (see
below). Programs written
for the original LPS, called LPS1 in these documents, need no translation, because
LPS2 reads LPS1's syntax unchanged.

Every other system on this page is read, or written, by a translator of Logical
English 2 (LE2), the sister editor for rules that do not change over time. Those
translators are in the `migration/` folder of the LE2 repository. A system whose
programs act over time becomes *Logical English for LPS*: a `.le` document whose
first line is `the target language is: lps.`, which LPS2 runs like any other
program ([Logical English for LPS](../reference/le-for-lps.md)). A system of timeless
rules becomes ordinary Logical English, which runs in LE2. The hosted service has LE2
beside LPS2. On your own installation, start LPS2 with a copy of LE2
([Logical English](../guide/ide.md#logical-english) in the guide to the editor); until
you do, the menus say that the translator is missing.

All these translators are open source, under the Apache License 2.0, like the rest
of LPS2 and LE2, and they are published "as is".

## The ideas you will meet

The twins that LPS2 opens are made the same way as the twins of LE2, and the guides
use the same words for them: a *twin*, its *ledger*, the three verdicts *encoded*,
*approximated* and *residue*, a *residue block*, a *pending* expected answer, and a
program *written back*. Each of these is defined once, in
[the ideas you will meet](https://le2.logicalcontracts.com/docs/user/integrations/index.md#the-ideas-you-will-meet)
on LE2's page of the same name.

What is specific to LPS is what a twin is made of. A twin of a contract, a game or a
process is a program of fluents, events and causal laws, with reactive rules where
the source reacts to what happens: each balance, obligation or position on a board
is a fluent; each call, choice or move is an event; and each causal law says which
fluents an event starts and which it stops (see the [glossary](../reference/glossary.md)).
The tests of the source become a scenario, a sequence of observed events, and the
check is that the run of the twin ends in the state that the other system ends in.

On the hosted service, the PDDL and Inform 7 readers and **Misc ▸ Convert to
Logical English…** are open to every visitor. The Drools reader, **Deploy as
Solidity…** and every translator of LE2 are available to every signed-in visitor.
The sign-in is asked so that the service's usage limits can be counted per account
([Signing in](../guide/ide.md#signing-in)). If you have not signed in, the editor
says that the translator needs a sign-in. A server with no sign-in, such as LPS2 on
your own computer, lets every visitor use every translator it has.

## The map

A dotted arrow is a translator that is part of LPS2. A plain arrow is a translator
of LE2, and an arrow with two heads means that LE2 has translators in both
directions. The guides of the systems on the Logical English side of the diagram are
in LE2's documentation. Click a system to open its guide.

```mermaid
flowchart LR
  subgraph own["Read by LPS2 itself"]
    PD["PDDL"]
    IF["Inform 7"]
  end

  subgraph core["One language"]
    LPS(["<b>LPS</b> · LE for LPS<br/>actions, fluents, causal laws,<br/>constraints, a timeline"])
    LE(["<b>Logical English</b> · in LE2<br/>timeless rules, scenarios,<br/>explanations, views"])
    LE <-- "one language,<br/>target lps" --> LPS
  end

  SOL["Solidity / EVM"]
  DA["Daml / Canton"]
  L4["L4"]
  PO["Ponens policies"]
  DR["Drools DRL"]
  EP["Epilog"]
  LO["LOMO"]
  LR["LegalRuleML"]
  OTH["RuleSpec, DMN, Catala,<br/>OpenFisca and PolicyEngine,<br/>Rune, RUML, spreadsheets,<br/>Miniscript, s(CASP), Blawx,<br/>OIA, Socotra, OIPA"]

  PD -.-> LPS
  IF -.-> LPS
  DR -. "DRL, directly" .-> LPS
  DR -- "stateful rules" --> LPS
  DR -- "decision services" --> LE
  SOL -- "contracts" --> LPS
  LPS -. "Deploy as Solidity" .-> SOL
  LPS <--> DA
  PO <-- "policies as laws,<br/>traces as scenarios" --> LPS
  L4 -- "contracts" --> LPS
  L4 -- "rules" --> LE
  EP -- "games" --> LPS
  EP -- "rulesets" --> LE
  LO -- "duties through time" --> LPS
  LO <-- "registers" --> LE
  LPS -- "as norms" --> LR
  LE <--> LR
  OTH --- LE

  click PD "pddl" "PDDL and LPS"
  click IF "inform-7" "Inform 7 and LPS"
  click DR "drools" "Drools and LPS"
  click SOL "solidity" "Solidity and LPS"
  click DA "daml" "Daml and LPS"
  click L4 "l4" "L4 and LPS"
  click PO "ponens" "Ponens policies and LPS"
  click LPS "../reference/le-for-lps" "Logical English for LPS"
  click LE "https://le2.logicalcontracts.com/docs/user/integrations/index" "Logical English: other systems"
  click EP "https://le2.logicalcontracts.com/docs/user/integrations/epilog" "Epilog and Logical English (LE2 documentation)"
  click LO "https://le2.logicalcontracts.com/docs/user/integrations/lomo" "LOMO and Logical English (LE2 documentation)"
  click LR "https://le2.logicalcontracts.com/docs/user/integrations/legalruleml" "LegalRuleML and Logical English (LE2 documentation)"
  click OTH "https://le2.logicalcontracts.com/docs/user/integrations/index" "The other systems (LE2 documentation)"
```

## The systems

"Into LPS" means that LPS2 opens the other system's files as an LPS program; "out of
LPS" means that LPS2 writes an LPS program in the other system's format.

| System | Direction, and which translator | Guide |
|---|---|---|
| PDDL (planning domains and problems) | into LPS, by LPS2 | [PDDL](pddl.md) |
| Drools rule file (DRL) | into LPS, either by LPS2's own reader or by LE2's translator, which writes Logical English for LPS (and, for a rule base that only inserts facts, also a timeless decision service) | [Drools](drools.md) |
| Inform 7 story | into LPS, by LPS2: a Logical English story on LPS2's library for interactive fiction | [Inform 7](inform-7.md), and the tutorial [LPS for Inform users](../tutorials/inform-users.md) |
| Solidity contract | into Logical English for LPS, by LE2; out of LPS by LPS2 (**Deploy as Solidity…**) | [Solidity](solidity.md) |
| Daml (Canton) | into and out of LPS, by LE2 | [Daml](daml.md) |
| L4 | into LPS, by LE2: the contracts become Logical English for LPS; the rules become timeless Logical English, in LE2 | [L4](l4.md) |
| Ponens policies, which check the record of an AI agent's session | into and out of LPS, by LE2: each policy becomes a law that records a breach, each trace a scenario | [Ponens](ponens.md) |
| Epilog | into LPS, by LE2: the games and the programs with operations become Logical English for LPS; the rulesets become timeless Logical English, in LE2 | [Epilog, in LE2's documentation](https://le2.logicalcontracts.com/docs/user/integrations/epilog) |
| LOMO (the Legal Obligation Metadata Ontology of the European institutions) | LE2 reads and writes LOMO descriptions as timeless registers. LE2's LOMO translator also writes the duties of one case through time as Logical English for LPS: the five programs of `examples/migration/lomo/` were written that way. **File ▸ Open…** of a LOMO file gives the timeless register | [LOMO, in LE2's documentation](https://le2.logicalcontracts.com/docs/user/integrations/lomo) |
| LegalRuleML | out of LPS, as norms, by LE2; LE2 also reads it, as timeless Logical English | [LegalRuleML, in LE2's documentation](https://le2.logicalcontracts.com/docs/user/integrations/legalruleml) |
| Axiom RuleSpec, DMN, Catala, OpenFisca and PolicyEngine, Rune (and the Common Domain Model), RUML, spreadsheets (Excel), Bitcoin Miniscript, s(CASP) and Prolog, Blawx, Oracle Intelligent Advisor, Socotra, Oracle Insurance Policy Administration (OIPA) | into timeless Logical English, by LE2, which runs it; LE2 also writes several of them back | [Other systems, in LE2's documentation](https://le2.logicalcontracts.com/docs/user/integrations/index) |

## Opening another system's file

**File ▸ Open…** opens LPS programs (`.lps`, `.pl`) and Logical English documents
(`.le`). It also opens the files of other systems, and converts them into a program
as it opens them:

- a PDDL domain with its problem (`.pddl`);
- a Drools rule file (`.drl`) with its wording file (`.wording`);
- an Inform 7 story (`.ni`);
- when LE2 is installed beside LPS2, every kind of file that its translators read:
  a Solidity contract (`.sol`), a Daml source (`.daml`), an L4 file (`.l4`), a
  Ponens policy or trace (`.json`), an Epilog program, a zipped project, and the
  files of the timeless systems of the table above.

The tip of the menu item lists the files that this server can convert. Select the
files that belong together in one go: the editor pairs a PDDL problem with the
domain that it names, and a `.drl` with the `.wording` of the same name, and each
pair opens as one program. **File ▸ Open example from server…** offers the same
conversions for the examples on the server, among them the *migration twins*: the
programs that the translators wrote from Daml, Drools, Epilog, L4, Ponens and
Solidity sources, and from LOMO registers, in the folder `migration/`.

A file that goes through LE2 opens as a Logical English document. The translator's
notes are in a comment at the top: what it encoded, what it approximated, and what it
could not translate, and the status line points to them. A part that could not be
translated stays in the program as a residue block, a comment that you can translate
by hand.

## Seeing the original

**View ▸ The original this was converted from** shows the file that a program was
made from. For a file that you opened in this session, it is that file. For a program
opened from the server, it is the content of the `sources/` folder next to the
program.

## Writing a program for another system

- **Misc ▸ Deploy as Solidity…** first checks whether the program, an `.lps` program
  or a Logical English document for LPS, can become a Solidity contract. If it
  cannot, the editor lists the reasons, each with its line. If it can, the editor
  shows the contract, which you can copy or open in the Remix online editor (see
  [Solidity](solidity.md)).
- **Misc ▸ Export to another system…** writes a Logical English document in another
  system's format, with a translator of LE2. The menu offers only the formats that
  can express the document: a Logical English document for LPS can go out as Daml,
  as Ponens policies (when its laws record breaches) or as LegalRuleML norms, and a
  timeless document in the formats that LE2 writes. If the other system cannot say
  what the document says, the export writes nothing and lists the problems, each
  with its line.
- **Misc ▸ Convert to Logical English…** writes an `.lps` program as a Logical
  English document for LPS: the same program in sentences, in a new tab.

**Misc ▸ Deploy as WASM…** is not a translation: it puts the program and
SWI-Prolog's WebAssembly runtime into one web page, which runs the program in a
browser without a server.

## See also

- [The Migration Gallery in LPS2](gallery.md): for each system, what its translation
  was checked against, the result, an example to open and a video.
- [Logical English for LPS](../reference/le-for-lps.md), [the language reference](../reference/lps.md), [the glossary](../reference/glossary.md), [using the editor](../guide/ide.md).
- [Introducing LPS2, part four: other languages, in and out](../overview/introducing-lps2.md#part-four--other-languages-in-and-out).
- In LE2: [other systems: importing and exporting](https://le2.logicalcontracts.com/docs/user/integrations/index).
