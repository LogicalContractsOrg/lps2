# Migration ledger: shipping

Source: a Drools rule base (DRL) — shipping.drl
Translator: LE2 migration/drools (drl_twin.pl, over LPS2's lps_drools.pl)
Date: 2026-12-31

## Summary

| Verdict | Source elements |
|---|---|
| encoded | 3 |
| approximated | 0 |
| residue | 0 |
| **total** | 3 |

Fidelity: 0 source test(s) translated to scenarios; not run.

A source element is **encoded** when a documented mapping rule translated it with its meaning unchanged, **approximated** when the mapping changes its meaning in a documented way (see the note), and **residue** when it was not translated: it is marked in the program (`% RESIDUE <id> BEGIN ... END`) for the LE Contract Assistant or a person.

## Source elements

| Source element | Kind | Verdict | Mapping | In the program | Note |
|---|---|---|---|---|---|
| rule "an order with stock ships" (line 19) | rule | encoded | when ... then ... -> a reactive rule; its inserts, modifies and deletes -> events in the world with their causal laws | an order with stock ships |  |
| rule "a shipped order is no longer pending" (line 29) | rule | encoded | when ... then ... -> a reactive rule; its inserts, modifies and deletes -> events in the world with their causal laws | a shipped order is no longer pending |  |
| every stock has item widget, so the field tells no two of them apart: the reading leaves it out | field | encoded | a field every fact gives one same value -> left out of the fluent | the program | every stock has item widget, so the field tells no two of them apart: the reading leaves it out |

## Wording to review

5 sentence(s) have a place without a good name: it is called *a value* because the source's own name repeats a word of the sentence, or it still repeats one. The meaning is not affected; a better wording is a person's to give.

- `there is an order with id *an id* and state *a state*`
- `there is a stock with level *a value*`
- `the order with id *an id* and state *a state* ends`
- `the state of the order with id *an id* becomes *a state*`
- `the level of the stock becomes *a value*`

