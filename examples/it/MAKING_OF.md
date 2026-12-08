# Come sono stati fatti gli esempi di questa cartella / How the examples in this folder were made

| File | Made by | How |
|---|---|---|
| `incendio.le` | AI agent (Claude Opus 5.5, in Claude Code), 2026-12-08, at Miguel Calejo's request | Translated from `../le/fire_simple.le`. The names after `noto come` are those after `known as` in the English program, so that the two programs are read into the same rules. |
| `bonifico.le` | Same | Translated from `../le/bank_transfer.le`, the same way. |
| `README.md`, `MAKING_OF.md` | Same | |

## The record
- `tools/languages_test.pl` checks that each program is read into the same
  program as its English original, term by term. `./lps run
  examples/it/incendio.le` runs it.
- The programs were first written in `lpsPlus/docs/strategy/DocumentationUpgrade/lps_language_examples/it/`
  and published here once LE2 read them.

## What had to change in LE2 first (2026-12-08)
The programs say `dal secondo momento`, `fino al secondo momento`,
`del beneficiario`, `dell'ordinante`, `all'importo`. LE2 had no Italian
contractions (`i18n/languages.csv`, row `it`, column `contractions`), so
`dal` and `al` were words of their own and a time after them was not read.
The contractions of `a`, `da`, `di`, `in` and `su` with the articles
were added; `dell'`, `all'` and the like are now `di lo`, `a lo`. Answers
and explanations write the short forms again (`nel`, `dell'anno`).

A name with a capital (`Bob`) is read as a variable in places, in English
as in this language; the names are written in lower case, as in the English
examples.
