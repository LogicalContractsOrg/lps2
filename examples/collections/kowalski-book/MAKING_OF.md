# How the examples in this folder were made

These programs were adapted from Robert Kowalski's book *Computational Logic
and Human Thinking* (Cambridge University Press, 2011) by an AI agent: Claude,
an AI model made by Anthropic, working in the Claude Code tool at Miguel
Calejo's request. The agent wrote each document directly in Logical English for
LPS, from the book's example. No converter program was used.

| File | Made by | How |
|---|---|---|
| the twelve `.le` files | AI agent (Claude, in Claude Code), 2026-12-29 | Written from the book's sentences, as the survey of the book's examples in LogicalEnglish2 transcribes them (`docs/project/research/rk-book/bookExamples.md`). Each file's opening comment names its chapter and section. Where a document adds something that is not in the book, a comment in it or the table in `DETAILS.md` says so. |
| `README.md`, `DETAILS.md` | AI agent (Claude, in Claude Code), 2026-08-04, rewritten on later dates and on 2026-12-29 | |

`tools/rkbook_test.pl` runs every scenario of every document and compares all
the events of the run with a list. For `louse.le` and `mars_explorer.le`, the
actions in that list are the ones of the book's own traces.

## The first version

Until 2026-12-29 each example was here twice: a program in the older,
Prolog-like syntax (`<name>.lps`), which the agent wrote on 2026-08-04, and a
Logical English version of it, which the converter program `lps le` wrote with
the help of a file of words (`<name>.wording`). The converted documents kept the
shape of the older programs, and some of those had left the book: the Mars
explorer collected rocks, and the trolley was diverted before it ran away. The
new documents start again from the book. They have the same names, and a link to
an old `.lps` name opens the `.le` document.

Two of the older programs, `underground` and `fox_crow`, are in
`tools/kowalski_fixtures/`, where tests of other parts of LPS2 use them.

## The record

In LPS2 every commit carries Miguel Calejo's name. A commit made by the AI
agent says so in its message, with a line `Co-Authored-By: Claude …`.

- commit `f1491fe` (2026-08-04) "M19: Kowalski's book examples, in the language they were waiting for": adds the first `.lps` programs, `README.md` and `DETAILS.md`; agent commit.
- commit `493fca6` (2026-09-23) "LPS syntax to LE converter; conversion of Bob's book LPS examples": adds the converter and the converted `.le` files.
- commit `2df3df9` (2026-12-29) "Kowalski's book: the twelve examples written directly in Logical English for LPS": replaces them; agent commit.
