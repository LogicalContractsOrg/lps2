# The Migration Gallery in LPS2: the systems whose programs run here

*Kind: gallery · Audience: anyone deciding whether LPS2 can run their programs · Status: current (checked 2026-12-08)*

LPS, the Logic Production System, is a language for programs that act over time:
contracts, games, plans and policies. LPS2 opens the programs of the eight systems
below as LPS programs. For each system, this page says what the translation was
checked against, the result of that check, and where to see a translated program
run.

Four of the translators are part of LPS2: the readers of PDDL, Drools and Inform 7,
and the writer of Solidity contracts (**Deploy as Solidity…**). The others are
translators of Logical English 2 (LE2), the sister editor, and they write *Logical
English for LPS*: LPS written as English sentences
([Other systems and LPS](index.md) has the map). LE2's own
[Migration Gallery](https://le2.logicalcontracts.com/docs/user/integrations/gallery)
lists twenty-two systems, among them those whose programs become timeless Logical
English rules, and its [map of the systems](https://le2.logicalcontracts.com/docs/user/integrations/systems-map.html)
shows the ideas they share.

The organisations that make these systems did not write, examine or approve the
translators or the translations. The names of the systems are the trademarks of their
owners.

## How to read the results

Each result counts what was compared, out of how many, and gives the date of the
check. The comparison is with the other system's own engine wherever one could be
run, with the same cases given to the original and to the translation; where it
could not, the "Checked against" column says what was used instead. A difference is
counted as a difference, and the guide of the system says where it comes from.

A *twin* is the program that a translator wrote from another system's source. Some
expected results of a source are not checked yet, usually because they depend on a
part of the source that was not translated. These are *pending*: each is kept in the
twin's scenario as a comment with its reason, and counts neither as an agreement nor
as a difference. "Written back" means that a program was translated back into the
other system's format and run on that system's engine. When a program says
something the other system cannot express, the export refuses and names the lines,
rather than writing something with another meaning. These words are defined once, in
[the ideas you will meet](https://le2.logicalcontracts.com/docs/user/integrations/index.md#the-ideas-you-will-meet).

To see the file that a program was translated from, select
**View ▸ The original this was converted from** in the editor.

## The systems

"Both ways" means that LPS2 can also write an LPS program in the other system's
format.

| System | Direction | Checked against | Result | Open | Video | Guide |
|---|---|---|---|---|---|---|
| **Daml** (contracts on Canton, the ledger software of the Canton Network) | both ways, as Logical English for LPS (LE2's translators) | a Canton 3.5 sandbox; for the 4 scripts that set the time, the in-memory ledger of Daml Script | Of 22 Daml Scripts in 11 projects of the Daml SDK's templates, 18 end in the twin with exactly the active contracts that Daml ends with (15 September 2026). The other 4 depend on the ledger's time, on a value queried from the ledger, or on functions that are not translated, and the guide explains each. Written back: all 22 twins, exported as Daml and run on Canton, end in LPS2's final state (18 October 2026) | [Open](/ide?example=migration/daml/simple_iou/simple_iou.le) | [watch](https://www.youtube.com/watch?v=9Svirhcghb4) | [guide](daml.md) |
| **Drools** (business rule files; a project of Apache KIE, incubating) | into LPS, by LPS2's own reader or as Logical English for LPS (LE2's translator) | a session of Drools 10.2.0 | 5 of 5 rule bases end, in the twin, with the working memory that Drools ends with: 2 examples of Drools and 3 rule bases written for the check (15 September 2026). The Java code in the rules is not translated | [Open](/ide?example=migration/drools/insurance/insurance.le) | [watch](https://www.youtube.com/watch?v=sdb3BJdb5jE) | [guide](drools.md) |
| **Epilog** (a logic programming language from Stanford University): games, and programs with operations | into Logical English for LPS (LE2's translator) | EpilogJS, the engine of Epilog | Of the 75 games of the Epilog site that EpilogJS plays to the end within 120 seconds, 71 end in the twin in the state where EpilogJS ends them, and so do the 2 programs with operations (October 2026). Of the other 4 games, 2 keep functional terms in their state, which the translator does not translate, and 2 end in another state, not yet explained | [Open](/ide?example=migration/epilog/tictactoe/tictactoe.le) | [watch](https://www.youtube.com/watch?v=hqGWqiyA4So) | [guide in LE2](https://le2.logicalcontracts.com/docs/user/integrations/epilog) |
| **Inform 7** (interactive fiction): the assertions of a story | into LPS, by LPS2's own reader, as a Logical English story | the facts of each source's assertions, read by hand; and the ideal transcripts that Inform's test cases come with. Inform itself was not run | All 11 Inform programs (8 test cases of Inform, 3 examples of its documentation) translate, run their `Test me with` script to the end, and start in a state that holds the facts read by hand. For the 3 programs with no rules of their own, the run has the same events as a hand-written story that was checked against Inform's transcript (8 December 2026). The rules of a story are reported on their lines, not translated | [Open](/ide?example=if/inform/IQTest.ni) (*IQ Test*, from Inform's Recipe Book) | (none yet) | [guide](inform-7.md) |
| **L4** (legal rules and contracts; Legalese, from Singapore Management University): contracts | into Logical English for LPS (LE2's translator) | the evaluator of L4 (release `vscode-wasm-build-117`, of April 2026) | Of the 95 traces (`#TRACE`) in 16 files of L4's examples, 87 end in the twin where L4's evaluator ends them, and none ends elsewhere (29 September 2026). The other 8 are not translated: they are pending, each with its reason | [Open](/ide?example=migration/l4/because_example/because_example.le) | [watch](https://www.youtube.com/watch?v=Rb0rHYy1Ys8) | [guide](l4.md) |
| **PDDL** (the Planning Domain Definition Language of automated planning: actions, a first state and a goal) | into LPS, by LPS2's own reader, in one direction only | a PDDL plan simulator, which reads the PDDL files rather than the translation and replays each plan | All 14 example problems get a plan that the simulator accepts, and the 12 STRIPS plans are also valid for pyperplan 2.1. Of the 13 problems whose shortest plan is known, the default search finds a shortest plan for 12 and A* for all 13. The largest problem, `logistics-p1`, takes about three minutes (8 December 2026) | [Open](/ide?example=planning/blocks-p1.pddl) (four blocks, stacked into one tower) | [watch](https://www.youtube.com/watch?v=6csWIzdZiJI) | [guide](pddl.md) |
| **Ponens** (policies that check the record of an AI agent's session) | both ways, as Logical English for LPS (LE2's translators) | `ponens trace check`, the evaluator of Ponens (commit `2f91978`, 13 October 2026) | All 11,236 verdicts of Ponens are the same in the twins: 212 of the 213 policies of Ponens, each on 53 traces. Ponens gives no verdict on the other policy. Written back as Ponens policies, the twins give the same 11,236 verdicts | [Open](/ide?example=migration/ponens/esma_mifid_ai_investment_services/esma_mifid_ai_investment_services.le) | (not yet on the channel) | [guide](ponens.md) |
| **Solidity** (Ethereum smart contracts) | both ways: into Logical English for LPS (LE2's translator), out by LPS2 (**Deploy as Solidity…**) | the record of the Ethereum main network, replayed as calls; for the way back, the Solidity compiler and an Ethereum virtual machine | The twin of Circle's USDC contract replays the 822 transfers, mints and burns logged in blocks 25968820 to 25968831 (13 September 2026), and all 849 values it compares (the total supply and 848 balances) agree with the main network (`replay/usdc_window_12.le`). Written back: 5 twins, compiled and run on the virtual machine, end in LPS2's final state | [Open](/ide?example=migration/solidity/replay/usdc_window.le) (a shorter replay: 201 calls, all 215 values agree) | [watch](https://www.youtube.com/watch?v=xksKg0QvW6Y) | [guide](solidity.md) |

## See also

- [Other systems and LPS](index.md): the map of the translations, and what the menus
  do with each system.
- The full Migration Gallery, in LE2:
  <https://le2.logicalcontracts.com/docs/user/integrations/gallery>.
- The videos, all on one channel: <https://www.youtube.com/@logicalcontracts>.
