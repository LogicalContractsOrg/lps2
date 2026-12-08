# Comment les exemples de ce dossier ont été faits / How the examples in this folder were made

| File | Made by | How |
|---|---|---|
| `incendie.le` | AI agent (Claude Opus 5.5, in Claude Code), 2026-12-08, at Miguel Calejo's request | Translated from `../le/fire_simple.le`. The names after `connu comme` are those after `known as` in the English program, so that the two programs are read into the same rules. |
| `virement.le` | Same | Translated from `../le/bank_transfer.le`, the same way. |
| `README.md`, `MAKING_OF.md` | Same | |

## The record
- `tools/languages_test.pl` checks that each program is read into the same
  program as its English original, term by term. `./lps run
  examples/fr/incendie.le` runs it.
- The programs were first written in `lpsPlus/docs/strategy/DocumentationUpgrade/lps_language_examples/fr/`
  and published here once LE2 read them.

## What had to change in LE2 first (2026-12-08)
The programs say `jusqu'au deuxième moment`. LE2 read the elision
`jusqu'` and kept `au` as one word, so the time was `au deuxième moment`,
which is not a time. The word left after an elision is now read like any
other word, and `au` becomes `à le` (LE2 `tokenizer.pl`, `elide_word/5`).

A name with a capital (`Bob`) is read as a variable in places, in English
as in this language; the names are written in lower case, as in the English
examples.
