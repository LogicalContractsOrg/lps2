# The PDDL reader

*Kind: developer document · Audience: programmers working on LPS2 · Status: current (checked 2026-12-08)*

The user's guide is [PDDL and LPS](../../docs/user/integrations/pddl.md); it has the
mapping, the differences in meaning, what is not translated and the results. This
file is for someone changing the code.

## What it reads and writes

It reads a PDDL domain file and a PDDL problem file and writes LPS2's internal form
(`t(Term, src(File, Line, Col, pddl))` pairs, the shape that Logical English hands
over, `docs/dev/le-lps-interface.md` §1). Every term carries line 1 of the domain or
problem file as its origin: the reader does not record positions. Two callers turn
the terms into something a person sees:

- the editor (File ▸ Open, File ▸ Open example from server) writes them as an LPS
  program in the written form, with a header note, a list of warnings
  (`% What did not carry over:`) and a two-line trailer that puts the program into
  planning mode;
- the command line (`./lps pddl DOMAIN PROBLEM`) compiles them with the same
  trailer, runs the planner, prints the plan one numbered action per line
  (`0: (move d1 d2 peg2)`) and then the verdict of the plan simulator, on a line
  `; LPS2 simulator: valid`. When the translation gave `pddl_unsupported`
  warnings, a valid plan is reported as `valid only for the part translated (N
  warnings above)`, because the simulator ignores what the translator ignored.
  Until 8 December 2026 that line read `; VALIDATION: valid`, which looked like
  VAL's output.

## What it needs

Nothing outside LPS2. It does not use LE2, an outside planner or VAL.

## The files

| File | What is in it |
|---|---|
| `src/syntax/lps_pddl.pl` | The reader (`pddl_read/2`: s-expressions, `;` comments, names folded to lower case), the domain and problem structures (`pddl_domain/2`, `pddl_problem/2`), the translation (`pddl_to_internal/4`), and the plan simulator (`pddl_plan_valid/4`) |
| `src/edges/lps_api.pl` | Pairing a problem with its domain (`is_pddl_problem/1`, `pddl_domain_file/3`, `pddl_declared_domain/2`, `pddl_defines_domain/2`); `convert_files/4`, which adds the planning trailer; `render_converted/5` and `origin_note/2`, which write the header |
| `src/syntax/lps_surface_write.pl` | Writing internal terms in the written form, with a round-trip check: if the text does not read back as the same terms, the editor shows the internal form and a `surface_fallback` warning |
| `src/edges/lps_cli.pl` | `run_command(pddl, …)`, `pddl_report/5` (the plan, the planner's statistics, the verdict) and `horizon_hint/1` |
| `src/core/lps_planner.pl` | The planner that every LPS program with `achieve` uses: `bfs`, `greedy` (level sum over a relaxed planning graph; the code's comment calls it h^add, which it is not), `astar` (h_max), `auto`; nothing in it is specific to PDDL |
| `src/core/lps_explain.pl` | `why_not` with the verdict `not_applicable`, which names the denial and each condition's value |
| `tools/pddl_test.pl` | The test: translation checks, then every problem planned and simulated, then A\* against the known shortest lengths |
| `tools/surface_test.pl` | The round-trip check of the written form on each translated example |
| `examples/planning/` | Seven domains, fourteen problems, and `MAKING_OF.md` with the origin of each file |

## How to run it

```sh
./lps pddl examples/planning/blocks-domain.pddl examples/planning/blocks-p1.pddl
./lps pddl D.pddl P.pddl --horizon 30 --search astar --max-time 34
```

`--nodes` is not passed to the planning directive by `./lps pddl`; the `auto`
budget is the planner's default of 1,000 states.

To see the program that the editor would show, without the editor:

```sh
./myswipl.sh -q -g "consult('src/lps.pl')" \
  -g "lps_api:example_converted('planning/hanoi-p2', N, T, D), write(T), nl, print(D), nl" -t halt
```

## The mapping

See [How PDDL maps to LPS](../../docs/user/integrations/pddl.md#how-pddl-maps-to-lps)
in the guide. Points that matter when changing the code:

- One variable map per action (`var_map/2`) is threaded through every literal, so
  the `?x` of the parameters and the `?x` of an effect are the same Prolog
  variable. An earlier version round-tripped terms through `term_to_atom/2` and
  lost that sharing without any visible sign.
- `dnf/4` writes conditions in disjunctive normal form; a precondition becomes one
  denial per disjunct of its negation. No `findall/3` may be used in that code:
  it copies terms, and a copied condition no longer shares variables with its
  action.
- `ordered/2` puts type generators first, then conditions that bind from the
  state, then tests, because a negation or comparison over an unbound variable
  asks the wrong question.
- A predicate in `:init` that no effect changes is static (`static_predicates/3`)
  and is written as a plain clause, not `l_timeless/2`, because the compiler then
  also asserts it into the program's module, which a denial that calls it needs.
- Declarations are templates (`clear(_)`), not `clear/1`: an engine that does not
  recognise an action as declared cannot reduce a goal to it, so the plan is
  found and then nothing executes.
- Type facts are written only for the types that the translation asks about, and
  a parameter's type is checked only when not every object has it, unless no
  precondition mentions the parameter (then the type is its only generator).
- `of_type` and `goal_reached` become `pddl_of_type` and `pddl_goal_reached` when
  the domain already uses the name.

## How it is checked

```sh
./myswipl.sh -q -g "consult('tools/pddl_test.pl')" -g "pddl_test:main" -t halt
./myswipl.sh -q -g "consult('tools/pddl_test.pl')" -g "pddl_test:quick" -t halt
```

`quick` leaves out `logistics-p1`, which takes about three minutes. Runs of
8 December 2026 (SWI-Prolog 10.1.12, Linux; planner as of commit `91d8f13` of
5 December): `main` before the change to the verdict line, 17 of 17 translation
checks, 14 of 14 plans valid, 12 of 12 known shortest plans found by A\* (12
minutes in all, most of it `logistics-p1` and the A\* runs); `quick` after it, with
`gripper-p2`'s optimum set to 17, 17 of 17 translation checks, 13 of 13 plans
valid and 13 of 13 known shortest plans found by A\*.

The simulator `pddl_plan_valid/4` evaluates the PDDL formulas directly and never
sees the translated terms, but it shares the reader and the helpers
`typed_list/2`, `object_types/3`, `literal_shape/1` and `literal_term/2` with the
translator. A mistake in reading PDDL text would therefore not be caught by it.

### Outside checks, 8 December 2026

Run in a Python 3.13 virtual environment outside the repository
(`pip install pyperplan up-fast-downward unified-planning`; no root, no compiler).
VAL could not be used: it has no binary release, and the machine has no C++
compiler to build it.

| Problem | Horizon in the test | `auto` steps (search, planning ms) | A\* steps (planning ms) | Fast Downward 26.6 optimum | pyperplan 2.1 BFS | Unified Planning 1.3.0 validator |
|---|---|---|---|---|---|---|
| `blocks-p1` | 14 | 6 (bfs, 71) | 6 (118) | 6 | 6 | valid |
| `blocks-p2` | 14 | 10 (bfs, 49) | 10 (98) | 10 | 10 | valid |
| `blocks-p3` | 14 | 6 (bfs, 55) | 6 (89) | 6 | 6 | valid |
| `gripper-p1` | 24 | 11 (bfs, 255) | 11 (573) | 11 | 11 | valid |
| `gripper-p2` | 30 | 23 (greedy, 2,097) | 17 (9,654, by hand) | 17 | 17 | valid |
| `hanoi-p2` | 10 | 3 (bfs, 3) | 3 (5) | 3 | 3 | valid |
| `hanoi-p1` | 16 | 7 (bfs, 15) | 7 (28) | 7 | 7 | valid |
| `elevator-p1` | 16 | 7 (bfs, 13) | 7 (24) | 7 | 7 | valid |
| `elevator-p2` | 12 | 4 (bfs, 2) | 4 (4) | 4 | 4 | valid |
| `rover-p1` | 14 | 3 (bfs, 5) | 3 (6) | 3 | 3 | valid |
| `rover-p2` | 20 | 7 (bfs, 25) | 7 (37) | 7 | 7 | valid |
| `lights-p1` | 10 | 6 (bfs, 55) | 6 (63) | 6 (blind A\*) | cannot read ADL | valid |
| `lights-p2` | 8 | 3 (bfs, 3) | 3 (2) | 3 (blind A\*) | cannot read ADL | valid |
| `logistics-p1` | 40 | 30 (greedy, 179,724) | no plan in 25 minutes (5 December) | 26 (LM-cut, 10.9 s of search) | not finished | valid |

Fast Downward was run as
`fast-downward.py --plan-file P.plan DOMAIN PROBLEM --search "astar(lmcut())"`
(`astar(blind())` for `lights`, whose conditional effects LM-cut does not
support). pyperplan's A\* with LM-cut did not finish `logistics-p1` in ten
minutes; its greedy search with h_FF found 26 steps in 0.6 s. The plans validated
are those of `./lps pddl` (greedy, horizon 40, for `logistics-p1`; horizon 30 for
`gripper-p2`). A plan with two steps swapped, and one with an argument of the wrong
type, were rejected. The validator script:

```python
# usage: python upval.py DOMAIN PROBLEM PLAN   (PLAN = the output of ./lps pddl)
import sys, re
from unified_planning.io import PDDLReader
from unified_planning.shortcuts import get_environment, PlanValidator
get_environment().credits_stream = None
dom, prob, planfile = sys.argv[1:4]
r = PDDLReader()
problem = r.parse_problem(dom, prob)
text = "\n".join(re.sub(r"^\s*\d+\s*:\s*", "", l) for l in open(planfile)
                 if l.strip() and not l.startswith(';'))
plan = r.parse_plan_string(problem, text)
with PlanValidator(name="sequential_plan_validator") as v:
    print(v.validate(problem, plan).status.name, len(plan.actions), "steps")
```

An earlier replay on pyperplan 2.1's grounding (applying each ground operator in
turn) gave the same verdict for the twelve STRIPS plans.

## What is not translated

See [What is not translated](../../docs/user/integrations/pddl.md#what-is-not-translated)
in the guide. In the code, the supported and unsupported requirements are
`supported_requirement/1` and `unsupported_requirement/2`, the refused sections
`unsupported_section/1` and the problem's `:metric` and `:constraints`, and every
other refusal goes through `say/3`, which records one warning per construct.

## Licences

The code and the examples written for LPS2 are under the Apache License 2.0, as
is the rest of LPS2. The competition instances in `examples/planning/` were copied
from `potassco/pddl-instances`; `examples/planning/MAKING_OF.md` lists them.

## History

- **2026-08-04.** The reader, the translation and the simulator, written as
  milestone M12a with the simulator first, as the plan's rule for every way in
  required ("do not start a transpiler before its oracle is specified"); blocks,
  gripper and logistics from `potassco/pddl-instances`. The same day: hanoi,
  elevator and rover, all solved and validated, and the editor's conversion of a
  problem into a program in the written form, with its round-trip check.
- **2026-09-16.** `lights`, for typing, `or`, quantifiers, conditional effects and
  negative and disjunctive goals.
- **2026-11-25.** Planner: an action's missing arguments are bound from its
  effects.
- **2026-12-04/05.** A review in the persona of a planning specialist
  (`docs/project/reviews/PlanningSpecialistReview.md`), and what came of it:
  denials indexed by action, an AVL visited set, heaps, candidates made unique
  before checks, one-pass binding of an action from its requirements; positive
  preconditions kept in the relaxation; negative and intensional goals no longer
  dead ends; greedy search keeps the shortest path to each state; `search(astar)`
  on h_max, tested against the known shortest plans; plan statistics in the
  trace, the command line and the editor; `why_not` names the failed
  precondition; `:requirements` warnings; the horizon hint; the `auto` budget
  raised from 250 to 1,000 states. `gripper-p1` went from 26 seconds and 15 steps
  to 0.1 second and 11; `logistics-p1` from no end after forty minutes to about
  three minutes. Not done: action costs and derived predicates.
- **2026-12-08.** The guide rewritten; this file. Outside checks with pyperplan
  2.1, Fast Downward 26.6 and Unified Planning 1.3.0; `gripper-p2`'s optimum (17)
  in the test. The verdict line of `./lps pddl` renamed from `; VALIDATION:` to
  `; LPS2 simulator:`, with the `valid only for the part translated` form. After
  an outside review: the greedy heuristic is named level sum, not h_add.
