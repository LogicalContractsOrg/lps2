# Como foram feitos os exemplos desta pasta / How the examples in this folder were made

| File | Made by | How |
|---|---|---|
| `incendio.le` | AI agent (Claude Opus 5.5, in Claude Code), 2026-12-08, at Miguel Calejo's request | Translated from `../le/fire_simple.le`. The names after `conhecido como` are those after `known as` in the English program, so that the two programs are read into the same rules. |
| `transferencia.le` | Same | Translated from `../le/bank_transfer.le`, the same way, once LE2 read `torna-se` (below). |
| `README.md` | Same | |

## The record
- `tools/languages_test.pl` checks that `incendio.le` and `transferencia.le`
  are read into the same programs as `../le/fire_simple.le` and
  `../le/bank_transfer.le`, term by term. `./lps run
  examples/pt/incendio.le` runs it.

## What did not work at first, and was fixed in LE2 (2026-12-08)
`incendio.le` was written when three forms were not read, and it uses the
other correct form of each. LE2 now reads all three:

- **`num`** (`em um`) was not in the contractions of Portuguese (LE2
  `i18n/languages.csv`, row `pt`, column `contractions`). `há um incêndio
  num primeiro momento` is now read; the program still writes `em um
  primeiro momento`. Answers keep `em um`: a contraction with an indefinite
  article is read but not written, since `num` is the usage of Portugal only.
- **`até ao segundo momento`**: the contraction `ao` becomes `a o`, and the
  time after `até` (`a o segundo momento`) was not a time phrase. A time
  after the first word of a contraction is now read (LE2 `le_lps.pl`,
  `time_term/4`). The program still writes `até o segundo momento`.
- **`torna-se`**, the Portuguese keyword of an update (`lps_becomes` in LE2
  `i18n/keywords.csv`), was read as `torna`, `-`, `se`, so no update could
  be written in Portuguese, and the update of the bank transfer was misread
  with no warning. A keyword word with a hyphen is now one word (LE2
  `tokenizer.pl`, `join_hyphen_keywords/3`), and `transferencia.le` is in
  this folder.

A name with a capital (`Bob`) is read as a variable in places, in English as
in Portuguese; the names are written in lower case, as in the English
examples.
