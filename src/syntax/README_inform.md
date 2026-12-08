# The Inform 7 reader (`lps_inform.pl`)

This file is the developer README of LPS2's Inform 7 reader. The user guide is
[`docs/user/integrations/inform-7.md`](../../docs/user/integrations/inform-7.md); the
tutorial for Inform authors is
[`docs/user/tutorials/inform-users.md`](../../docs/user/tutorials/inform-users.md).
This README was created on 8 December 2026 (there was none before); the material
in it comes from the module's header comment, `tools/inform_test.pl` and
`docs/project/plans/InformPlan.md` (phase 4 and §7e).

## What it reads and writes

It reads one Inform 7 source text (`.ni`, or `.inform` on the command line) and
translates its *assertion register*: rooms, kinds (built-in and declared),
properties, placement (`in`, `on`, `carried by`, `worn by`, `contains`), the map,
doors (with `Through it is …` for a one-sided door), matching keys, quoted descriptions and the `Test me with` script. It writes:

- a *translated story*: a Logical English document (`the target language is: lps.`)
  that includes the
  interactive-fiction library `examples/if/world.le` and the turn clock
  `examples/if/turns.le`, with the script as `scenario one`;
- a companion text of `description/2` facts (the quoted descriptions), which the
  narrator (the text-writing part of `src/edges/lps_play.pl`, behind the IDE's play
  panel and `./lps play`) prints for rooms only;
- a list of diagnostics, one per sentence of the *rule register* (rules, grammar,
  tables, options, headings, scenes, conditions, property and value declarations,
  verbs, actions), one per sentence that matched no assertion form, and one per
  description whose text substitutions were kept unevaluated.

It never approximates: a sentence is either taken as an assertion or reported.
There is no writer in the other direction (phase 5 of the plan, export to Inform,
was argued against and not started).

## What it needs

SWI-Prolog with `library(pcre)`. The output is Logical English, so compiling or
playing a translated story needs LE2 loaded into LPS2 (`LPS_LE2_LIB` pointing at a copy of
LE2). The reader itself does not need LE2, and nothing needs Inform.

## The files

| File | What |
|---|---|
| `src/syntax/lps_inform.pl` | The reader: `inform_to_le(+File, -LEText, -CompanionText, -Diags)`, `inform_parse(+File, -Sentences, -Diags)` (for tests), and `story_name/2` (`IQTest` → `iqtest_ni`) |
| `src/edges/lps_cli.pl` | `./lps inform STORY.ni [--out DIR]`; `compile_with(inform, …)`, so that `./lps run` takes a `.ni` |
| `src/edges/lps_play.pl` | `compile_story/3` for a `.ni`: `./lps play` and the IDE's play panel; drops the scenario and the maximum time |
| `src/edges/lps_api.pl` | `example_converted/5` (the example picker) and `convert_files/4` → `inform_converted/5` (**File ▸ Open…**): the translated story with the diagnostics as a comment block at the top (`notes_comment/3`). The companion is dropped here, since the IDE opens one document |
| `examples/if/inform/` | The 11 Inform programs (`.ni`), with `NOTICE.md`, `README.md` and `MAKING_OF.md` |
| `examples/if/world.le`, `turns.le` | The library and the clock the stories include |
| `examples/if/*.le`, `examples/if/expected/*.pl` | *Finished stories*, written by hand from some of the same programs, and their recorded events (made by `tools/if_test.pl`) |
| `tools/inform_test.pl`, `tools/inform_test.sh` | The check (below) |

How the module works: `inform_parse/3` removes comments (square brackets outside
quotes, nested, keeping newlines so that line numbers stay right) and splits the
text into sentences, at a full stop outside quotes, at a blank line, or at a closing
quote followed by a capital letter; a line ending in a colon is a rule preamble, and
its body up to the next blank line is skipped. Each sentence is first tested against
`rule_register/2` (prefixes, then shapes on the sentence with its quoted text
blanked), then against the assertion forms in a fixed order (`assertion/1`: quoted
text, `Test me`, `The description of`, kind declaration, matching key, `There is`,
`Through`, map, `contains`, carried/worn, `is a`, `is in`, property). A property
stated of one object (`set_prop/2`) replaces the one it contradicts, which its kind
may have given. The facts go into a
dynamic `w/1` world, with `last_room/1` and `last_subject/1` for `here` and `It`;
`emit_le/3` and `emit_companion/2` write the two texts. Nothing in the rules or
forms names a source text, a character or a property of one of the sample programs.

## How to run

```sh
export LPS_LE2_LIB=/path/to/LogicalEnglish2
./lps inform examples/if/inform/IQTest.ni                    # translated story, then "% ---- companion ----", then the companion; diagnostics on stderr
./lps inform examples/if/inform/IQTest.ni --out build/story  # writes iqtest_ni.le, iqtest_ni.lps, and world.le if absent
./lps run    examples/if/inform/IQTest.ni
./lps play   examples/if/inform/NegatedRP.ni
```

An include is resolved against the document's own directory only, which is why
`--out` copies `world.le` beside the translated story (and why a moved one needs `world.le`
and `turns.le` beside it).

## The mapping

The construct-by-construct mapping, the defaults that are reproduced (a door closed
and openable unless said; the player in the first room; a connection both ways, done
by the library; container or supporter inferred from what something holds) and the
script's four cycles per command are in the user guide,
[How Inform 7 maps to LPS](../../docs/user/integrations/inform-7.md#how-inform-7-maps-to-lps).

## How it is checked

```sh
LPS_LE2_LIB=/path/to/LogicalEnglish2 tools/inform_test.sh
```

The shell script runs `inform_test:regressions/0` once, then `inform_test:one/1` for
each program in its own process: the 11 translations through LE2 in one SWI-Prolog
process grew past what a 6 GB container allows, and a container that kills the gate
looks like a gate that hangs. (`inform_test:main/0` runs all in one process, for a
machine with the memory.) Stories are written to `build/inform_out/` beside copies
of `world.le` and `turns.le`.

For each program (`expect/4` in `tools/inform_test.pl`):

1. the translated story compiles and its script runs to `success`;
2. the first state holds the fluents, and the program the timeless facts, read by
   hand from the assertions (81 facts in all);
3. for ImplicitConnections, NothingAsTerm and NegatedRP, the events, cycle by cycle
   and compared as sorted lists with names normalised, equal the recorded events of
   the finished stories, recorded in `examples/if/expected/`, which `tools/if_test.pl`
   checked against Inform's ideal transcripts (the `--I.txt` files of the Inform
   repository). These three are the programs whose rules make no event
   (NothingAsTerm's one every-turn rule only says something).

`regressions/0` checks 7 single sentences on small sources: a table is reported as a
table; a scene and its begins/ends sentences add nothing; a sentence with `when` is
not an assertion; square brackets are comments outside quotes and substitutions
inside; names and properties are not special-cased to the samples; `nowhere` is no
exit and not a room; a translated story is not named like a finished one.

Result on 8 December 2026 (LPS2 `6e7393a`, LE2 `e1f49ab5`): 7 of 7 regression checks
and 11 of 11 programs pass. Diagnostics per program: ImplicitConnections 0,
NothingAsTerm 1, NegatedRP 1, NPCGoingTwistily 1, Regarding 3, GoingSouthIn 2,
TakingInventory 2, C9SceneEndSequence 7, IQTest 6, BostonCream 31, MRE 15. Each
translation takes a few seconds, most of it LE2 reading the library again; a cache
keyed on the library's text would remove that, and would belong in LE2.

Inform itself is not run. A clone of the Inform repository, used to read the test
cases and transcripts, can be kept in `build/inform/inform/` (gitignored); the one
used was at commit `5c7ba42` (24 June 2026, build 6Y13).

## What is not translated

The rule register, listed sentence by sentence in the user guide under
[What is not translated](../../docs/user/integrations/inform-7.md#what-is-not-translated),
and the known misreadings under
[Differences in meaning](../../docs/user/integrations/inform-7.md#differences-in-meaning).
In short: rules, `Understand`, tables, scenes, `usually`, either/or properties of a
single object, relations, numbers and times are reported; a quoted sentence after a
thing becomes its description, where Inform makes it the initial appearance; text
substitutions other than single characters and breaks are kept as written; a
sentence starting with a rule word (`To look is a verb`) is reported as a rule;
commands of the script that the library does not have (`get all`, requests to
characters, the source's own verbs) become comments.

## Licences

The module and the library are Apache-2.0, as LPS2. The 11 programs in
`examples/if/inform/` are copied from https://github.com/ganelson/inform, © Graham
Nelson 2006–2022, under the Artistic License 2.0 (`examples/if/inform/NOTICE.md`);
the explanatory prose of the three documentation examples was removed.

## History

- **4 September 2026.** Phase 4 of `docs/project/plans/InformPlan.md`, built the same
  day as phases 0 to 3 (the library, the play driver `lps_play.pl`, the finished story *Alice*). The front end
  was about 600 lines: a sentence splitter that knows Inform's quoting and rule
  preambles, a dozen assertion forms as regular expressions, a small world model and
  an emitter. Commit `141e4a4` added the 11 `.ni` files and `NOTICE.md`. Findings
  (§7e of the plan): the assertion register is separable, since every sentence of the
  corpus was either taken or reported; Inform's defaults (door closed, player in the
  first room, connections both ways, `It` and `here`) had to be reproduced, each
  having first given a wrong initial state; the script goes through the play driver's own
  short forms, and the three programs whose rules make no event then reproduce the
  finished stories' events, which gives a check against Inform's transcripts
  without running Inform; a translated story is a world to write rules for, not a
  game; the gate has to run one program per process; a translated story plays
  (`./lps play examples/if/inform/NegatedRP.ni`).
- **8 September 2026** (commit `95480fc`). The turn clock moved out of `world.le`
  into `turns.le` (§7f of the plan); generated stories include both.
- **16 September 2026** (commits `62ddab8`, `1790e38`, "doc clean up, uncovered bugs
  fixed"). Text substitutions inside quotes kept and reported instead of stripped,
  single-character substitutions written out, nested comments; `nowhere`; the `_ni`
  suffix on story names, so a translated story never replaces a finished one; the
  check compares names the way finished stories now write them (`'the jewel
  box'`); the regression checks.
- **8 December 2026.** This README; the user guide rewritten as a migration guide.
- **8 December 2026, after a review by an Inform author.** Two fixes, each checked by
  hand on a small source and followed by a full run of `tools/inform_test.sh` (7 of 7
  and 11 of 11, as before): `Through it is X` (or `Through the D is X`) now gives a
  one-sided door its far side, where before the door led to an invented room
  `beyond_<door>`; and a property stated of one object (`The jewel box is open.`) now
  replaces the contradicting property that its kind gave (before, the box stayed
  closed). Known, not fixed: a one-sided door is passable both ways (the library's
  `leads` is symmetric); `usually` sentences, `It is everywhere` and backdrops'
  placement are not read; headings are reported like rules.
