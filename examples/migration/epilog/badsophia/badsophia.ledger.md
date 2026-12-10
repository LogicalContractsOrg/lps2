# Migration ledger: badsophia

Source: an Epilog game (Stanford Epilog, Games page) — badsophia.hrf
Translator: LE2 migration/epilog (epilog_twin.pl)
Date: 2026-12-10

## Summary

| Verdict | Source elements |
|---|---|
| encoded | 5 |
| approximated | 0 |
| residue | 0 |
| **total** | 5 |

Fidelity: 0 source test(s) translated to scenarios; not run.

A source element is **encoded** when a documented mapping rule translated it with its meaning unchanged, **approximated** when the mapping changes its meaning in a documented way (see the note), and **residue** when it was not translated: it is marked in the program (`% RESIDUE <id> BEGIN ... END`) for the LE Contract Assistant or a person.

## Source elements

| Source element | Kind | Verdict | Mapping | In the program | Note |
|---|---|---|---|---|---|
| play/8 | operation | encoded | an operation definition -> causal laws (initiates / terminates), the operations it calls inlined | play |  |
| goal/2 | view | encoded | a view over the state -> an intensional fluent | goal |  |
| terminal/0 | view | encoded | a view over the state -> an intensional fluent | terminal |  |
| role | game declaration | encoded | the roles: the values of the goal and control places (no sentence of their own) | the program |  |
| init | game declaration | encoded | the initial state (`initially`), init evaluated | the program |  |

