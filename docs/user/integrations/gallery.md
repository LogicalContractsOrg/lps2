# The Migration Gallery in LPS2: the systems whose programs run here

*Kind: gallery · Audience: anyone deciding whether LPS can read their programs · Status: current (2026-12-05)*

LPS (Logic Production Systems) is a language for programs that act over time, for
example contracts, games and plans. A *translator* is a program that reads the files of
a different system and writes the same program for LPS. Each translation was checked
against the other system, or against a program that reads the files of the other
system. This page tells, for each system, what the translation was checked against,
and the result.

Most of these translators write *Logical English for LPS*. Logical English for LPS is
Logical English (LE), a way to write rules in English, for programs that act over
time. Two translators are part of LPS2 itself: the PDDL reader and the Drools reader.

The full Migration Gallery is in the Logical English editor, LE2:
<https://le2.logicalcontracts.com/docs/user/integrations/gallery>. That page lists all
twenty-two systems, also the systems whose programs become timeless Logical English
rules. Its [map of the systems](https://le2.logicalcontracts.com/docs/user/integrations/systems-map.html)
shows the ideas that the systems share.

The organisations that make these systems did not write, examine or approve the
translators or the translations. The names of the systems are the trademarks of their
owners.

## Contents

- [The systems](#the-systems)
- [How to read the results](#how-to-read-the-results)
- [See also](#see-also)

## The systems

"Both ways" means that LPS2 can also write an LPS program in the format of the other
system.

| System | Direction | Checked against | Result | Open | Video | Guide |
|---|---|---|---|---|---|---|
| **Daml** (contracts on Canton, the ledger software of the Canton Network) | both ways, as LE for LPS | a Canton sandbox. For the 4 scripts that set the time: the IDE Ledger of Daml Script | 18 of 22 scripts end with exactly the active contracts of Daml. The guide explains the other 4 | [Open](/ide?example=migration/daml/simple_iou/simple_iou.le) | [watch](https://www.youtube.com/watch?v=9Svirhcghb4) | [guide](/docs/user/integrations/daml) |
| **Drools** (business rule files; a project of Apache KIE, incubating) | into LPS, directly or as LE for LPS | a session of Drools 10.2.0 | 5 of 5 small rule bases end with the same working memory as Drools. The Java code in the rules is not translated | [Open](/ide?example=migration/drools/insurance/insurance.le) | [watch](https://www.youtube.com/watch?v=sdb3BJdb5jE) | [guide](/docs/user/integrations/drools) |
| **Epilog** (a logic programming language from Stanford University): games | into LE for LPS | EpilogJS, the engine of Epilog | 71 of 75 games, and 2 programs with operations, end in the same state as in EpilogJS | [Open](/ide?example=migration/epilog/tictactoe/tictactoe.le) | [watch](https://www.youtube.com/watch?v=hqGWqiyA4So) | [guide in LE2](https://le2.logicalcontracts.com/docs/user/integrations/epilog) |
| **L4** (legal rules and contracts; Legalese, from Singapore Management University): contracts | into LE for LPS | the evaluator of L4 (the release of April 2026) | 87 of 95 contract runs end at the same point as in L4. The translator did not translate the other 8 | [Open](/ide?example=migration/l4/because_example/because_example.le) | [watch](https://www.youtube.com/watch?v=Rb0rHYy1Ys8) | [guide](/docs/user/integrations/l4) |
| **PDDL** (the Planning Domain Definition Language of automated planning: actions, a first state and a goal) | into LPS, in one direction only | a PDDL plan simulator. The simulator reads the PDDL files, not the translation, and replays each plan | 14 of 14 example problems get a plan, and the simulator accepts all 14. A shortest plan is known for 12 problems, and the planner finds it for all 12. The largest problem, `logistics-p1`, takes about three minutes | [Open](/ide?example=planning/blocks-p1.pddl) (four blocks, stacked into one tower) | [watch](https://www.youtube.com/watch?v=6csWIzdZiJI) | [guide](/docs/user/integrations/pddl) |
| **Ponens** (policies that examine the record of the session of an AI agent) | both ways, as LE for LPS | `ponens trace check`, the evaluator of Ponens | 11,236 of 11,236 verdicts: 212 of the 213 policies of Ponens, each on 53 traces. Ponens gives no verdict on the other policy. Written back: the same 11,236 | [Open](/ide?example=migration/ponens/esma_mifid_ai_investment_services/esma_mifid_ai_investment_services.le) | (not yet on the channel) | [guide](/docs/user/integrations/ponens) |
| **Solidity** (Ethereum smart contracts) | both ways, as LE for LPS | the record of the Ethereum main network: 822 logged USDC transfers, mints and burns, replayed as calls. For the way back: the Solidity compiler and an Ethereum virtual machine | 849 of 849 values agree with the main network | [Open](/ide?example=migration/solidity/replay/usdc_window.le) (a shorter replay: 201 logs, 215 of 215 values) | [watch](https://www.youtube.com/watch?v=xksKg0QvW6Y) | [guide](/docs/user/integrations/solidity) |

## How to read the results

- **"18 of 22"** means that the other system gave 22 results. The translation gave
  the same result in 18 of these cases. Each guide tells what the differences are.
- **"Written back"** means that the LPS program was translated back into the format
  of the other system. Then it was run on the engine of that system.
- **A refusal is also a result.** A program can say something that the other system
  cannot express. Then the export refuses and names the lines. The export does not
  write something with a different meaning.
- **The original stays beside the translation.** To see the file that a program was
  translated from, select **View ▸ The original this was converted from**.

## See also

- [Other systems and LPS](index.md): the map of the translations, and what the menus
  do with each system.
- The full Migration Gallery, in LE2:
  <https://le2.logicalcontracts.com/docs/user/integrations/gallery>.
- The videos, all on one channel: <https://www.youtube.com/@logicalcontracts>.
