# Como foi feito o exemplo desta pasta / How the example in this folder was made

| File | Made by | How |
|---|---|---|
| `incendio.le` | AI agent (Claude Opus 5.5, in Claude Code), 2026-12-08, at Miguel Calejo's request | Translated from `../le/fire_simple.le`. The names after `conhecido como` are those after `known as` in the English program, so that the two programs are read into the same rules. |
| `README.md` | Same | |

## The record
- `tools/languages_test.pl` checks that `incendio.le` is read into the same
  program as `../le/fire_simple.le`, term by term. `./lps run
  examples/pt/incendio.le` runs it.

## What did not work (LE2 as of 2026-12-08)
The program is written in Portuguese that a Portuguese reader accepts, but
three forms that European Portuguese prefers are not read yet, so the program
uses the other correct form:

- **`num`** (`em um`) is not in the contractions of Portuguese
  (LE2 `i18n/languages.csv`, row `pt`, column `contractions`), so `há um
  incêndio num primeiro momento` is not read. The program writes `em um
  primeiro momento`.
- **`até ao segundo momento`**: the contraction `ao` becomes `a o`, and the
  time after `até` (`a o segundo momento`) is then not a time phrase
  (LE2 `le_lps.pl`, `time_term/4`). The program writes `até o segundo
  momento`.
- **`torna-se`**, the Portuguese keyword of an update (`lps_becomes` in LE2
  `i18n/keywords.csv`), is one word with a hyphen, but the tokenizer reads
  `torna-se` as `torna`, `-`, `se`. No update can be written in Portuguese.
  The translation of `../le/bank_transfer.le` is therefore not in this
  folder: its update `o saldo do beneficiário que é um número torna-se número
  + quantia` is read, with no error and no warning, as the fluent `o saldo de
  … é …` with the words `um número torna-se número + quantia` as the amount.

A name with a capital (`Bob`) is read as a variable in places, in English as
in Portuguese; the names are written in lower case, as in the English
examples.
