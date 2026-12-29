# Kowalski's book in LPS: the details

*Computational Logic and Human Thinking: How to be Artificially Intelligent*
(Kowalski, CUP 2011) is the book LPS and Logical English both descend from.
The LogicalEnglish2 repository has already done two thirds of a job on it:

- **`docs/project/research/rk-book/bookExamples.md`** — a 4,979-line survey cataloguing **226
  examples**, each transcribed and judged twice: complete or fragment, and
  *fits current LE* / *partially* / *not yet*, naming the missing construct.
- **`examples/moreExamples/collections/kowalski-book/`** — **22 `.le` programs**, one per example
  that fitted, all verifying clean.

The remaining **132** are the interesting ones here, because of *why* they were
left out. `bookExamples.md`'s own list of what LE lacks reads as a description
of LPS: maintenance goals and the observe–think–decide–act cycle; event- and
situation-calculus primitives; explicit integrity constraints and prohibitions;
forward-chaining condition–action rules.

Counting the blockers each of those 132 entries names:

| | count | |
|---|---:|---|
| blocked **only** on constructs LPS has | 68 | the cycle, maintenance goals, constraints, forward chaining, the event calculus |
| blocked on things **LPS also lacks** | 27 | connection graphs and resolution machinery, decision-theoretic utilities and probabilities, biconditionals used as equivalences, full self-reference |
| mixed | 4 | need splitting |
| blocker not named mechanically | 33 | a case-by-case read |

## What is here

Twelve programs, chosen to cover the chapters whose subject *is* the agent
cycle, and to put at least one program against each construct that timeless
Logical English could not express. Each names its chapter and section in its
opening comment, and quotes the sentences of the book that it follows.

| file | book | what it is for |
|---|---|---|
| `underground.le` | ch. 1, §8.6 | the Emergency Notice: a goal reduced to an action in two steps, two rules for the driver, and a prohibition. The book's flagship example. Three scenarios: in a station, between stations, no emergency |
| `penalty.le` | §1.5 | the penalty sentence as an *inhibitor of action*: the belief says what improper use leads to, the prohibition forbids only the result, and together they stop Bob but not the vandal |
| `fox_crow.le` | ch. 3, §8.5 | the fox's goal and plan, and the crow's reaction. The second scenario is §3.4, the crow that knows what the fox knows |
| `louse.le` | §7.5 | three condition-action rules. The conflict that a production system settles by priority is settled by an exception, `rule forward does not apply if the louse is tired`. The run is the book's trace |
| `mars_explorer.le` | §7.7 | four condition-action rules with a memory, on the book's map. The run is the book's trace |
| `hunger.le` | §8.3 | the maintenance goal with explicit times: the food can come later. The persistence axiom that the book needs is not written, because LPS does not need it |
| `umbrella.le` | §11.2 | the part of a decision problem that needs no probabilities: the two alternatives, and the constraint `I must not get wet` that chooses between them |
| `trolley.le` | §12.2–12.3 | the runaway trolley, and the case for moral constraints, with the book's exception for a person who threatens the life of others |
| `violations.le` | §12.4 | Chisholm's paradox as goals and constraints, with the book's repair. The complaint of the neighbour is an addition: what happens after a violation |
| `citizenship_time.le` | §6.2–6.3 | the British Nationality Act with time: citizenship starts at an event, lasts, and can end. Registration under section 1(3) is an addition |
| `event_calculus.le` | §13.3–13.5 | the calculus of events, predicting. The book's story of the crow and the cheese, in which the axiom itself is not written |
| `plan_generation.le` | §13.6 | the same kind of sentences, used to find a plan: `the goal is that the fox has the cheese` |

## What the book writes, and what these documents write

| in the book | in Logical English for LPS |
|---|---|
| a maintenance goal, `if there is an emergency then I get help` | the same sentence, a reactive rule (`if … then …`) |
| a belief that reduces a goal, `a person alerts the driver if the person presses the button` | the same sentence with its times: `I alert the driver from a time to a second time if …` |
| a prohibition, `if … then false` | `it must not be true that …` |
| `an event initiates a fact`, `an event terminates a fact` | `when <event> then <fact>`, `when <event> then it is not the case that <fact>` |
| the persistence axiom | nothing: a fluent lasts until an event ends it |
| priority between two condition-action rules | `rule … does not apply if …` |

Three differences from the book are due to LPS:

- **A run starts at time 1**, so in `event_calculus.le` the first event is at
  time 1 and not at the book's time 0.
- **A goal about a fact does not find its own actions**, outside planning. The
  book reduces *I have the food* to *I pick up the food* with the persistence
  axiom. `hunger.le` and `fox_crow.le` give the step a name (`gets`, `tricks`)
  and say how it is done.
- **A rule about a state fires in every cycle in which the state holds.** So
  the rule of `underground.le` also asks that the driver is not alerted yet;
  without that, I would press the button until the end of the run.

Run them all, with every scenario:

```sh
LPS_LE2_LIB=/path/to/LogicalEnglish2 ./myswipl.sh -q -g "consult('tools/rkbook_test.pl')" -g "rkbook_test:main" -t halt
```

## Coverage, honestly

**Converted (12 files, above).** Each keeps the *logical content* of its
example, and as many of the book's words as the language allows.

**Folded.** Several catalogued entries are the same example at different stages
of the book's exposition — §1.2's disambiguated sentences and §1.4's forward
reasoning, and §8.6's return to the notice, are `underground.le`; §7.9 and
§7.10's production-system readings are `louse.le` and `mars_explorer.le`; §8.5's
fox and crow is `fox_crow.le`; §13.7's partially-ordered time and §13.8's
timekeeping are `event_calculus.le`, whose cycle counter *is* the book's time.

**Excluded, with the reason.** Of the 132, the 27 blocked on things LPS also
lacks stay excluded, and saying so is the point — the discipline of the Logical English work applied
to a second surface:

| what | why LPS cannot express it |
|---|---|
| connection graphs, resolution steps (ch. 3 §3.3, ch. 4, appendix) | proof-machinery diagrams, not programs. LPS has a derivation forest and shows it, but it is a *record* of a run rather than a search space to draw |
| decision-theoretic utilities and probabilities (ch. 11 §11.2–11.4) | there are no numbers on outcomes in LPS, and adding some would be a different language. The constraint half is in `umbrella.le` |
| biconditionals as equivalences (ch. 15) | LPS clauses are conditionals; the completion is a semantics, not a construct |
| full object/meta-language mixing and self-reference (ch. 14, ch. 16) | a program can call Prolog, which is the escape hatch, but the book means something stronger |
| the figures | connection graphs, search trees and semantic networks are pictures of reasoning, and reproducing them is a drawing exercise |

**Not yet done.** The remaining entries — chapters 2, 9, 10 and 15's
abduction-heavy material, and the 33 whose blocker was not named mechanically —
are read but not converted. Abduction in particular deserves care rather than
speed: LPS has no `unknown`, and whether the right rendering is an open
predicate or an `achieve` is a judgement the book's own examples should settle.
