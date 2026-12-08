# Cómo se hicieron los ejemplos de esta carpeta / How the examples in this folder were made

| File | Made by | How |
|---|---|---|
| `incendio.le` | AI agent (Claude Opus 5.5, in Claude Code), 2026-12-08, at Miguel Calejo's request | Translated from `../le/fire_simple.le`. The names after `conocido como` are those after `known as` in the English program, so that the two programs are read into the same rules. |
| `transferencia.le` | Same | Translated from `../le/bank_transfer.le`, the same way. |
| `README.md`, `MAKING_OF.md` | Same | |

## The record
- `tools/languages_test.pl` checks that each program is read into the same
  program as its English original, term by term. `./lps run
  examples/es/incendio.le` runs it.
- The programs were first written in `lpsPlus/docs/strategy/DocumentationUpgrade/lps_language_examples/es/`
  and published here once LE2 read them.

## What had to change in LE2 first (2026-12-08)
The programs say `un primer momento` and `un tercer momento`. LE2 knew only
`primero` and `tercero` as words that tell two variables of one kind apart
(`i18n/keywords.csv`, row `qualifier`), so `un primer momento` was not
read. `primer` and `tercer` were added.

A name with a capital (`Bob`) is read as a variable in places, in English
as in this language; the names are written in lower case, as in the English
examples.
