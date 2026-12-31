# Migration ledger: discount

Source: a Drools rule base (DRL), as a decision service — discount.drl
Translator: LE2 migration/drools (drl_twin.pl)
Date: 2026-12-31

## Summary

| Verdict | Source elements |
|---|---|
| encoded | 2 |
| approximated | 0 |
| residue | 0 |
| **total** | 2 |

Fidelity: **1 of 1** source test expectation(s) reproduced (100%).

A source element is **encoded** when a documented mapping rule translated it with its meaning unchanged, **approximated** when the mapping changes its meaning in a documented way (see the note), and **residue** when it was not translated: it is marked in the program (`% RESIDUE <id> BEGIN ... END`) for the LE Contract Assistant or a person.

## Source elements

| Source element | Kind | Verdict | Mapping | In the program | Note |
|---|---|---|---|---|---|
| rule "Gold customers with a large order get the best rate" (line 21) | rule | encoded | an insert -> a rule concluding the inserted fact; salience -> the order of the rules (a rule not excluded by one of higher salience says it does not apply) | Gold customers with a large order get the best rate | salience 10 |
| rule "Everyone else with a large order gets the standard rate" (line 31) | rule | encoded | an insert -> a rule concluding the inserted fact; salience -> the order of the rules (a rule not excluded by one of higher salience says it does not apply) | Everyone else with a large order gets the standard rate | salience 5 |

## Wording to review

3 sentence(s) have a place without a good name: it is called *a value* because the source's own name repeats a word of the sentence, or it still repeats one. The meaning is not affected; a better wording is a person's to give.

- `there is a customer called *a name* with tier *a value*`
- `there is an order for *a customer* with size *a value*`
- `there is a discount for *a customer* with rate *a value*`

## Source tests

| Source test | Query | Result | Detail |
|---|---|---|---|
| drools_run | discount | pass |  |

