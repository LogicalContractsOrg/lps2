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
  trailer, runs the planner, prints the plan in the IPC plan format and then the
  verdict of the plan simulator.

## What it needs

Nothing outside LPS2. It does not use LE2, an outside planner or VAL.

## The files

| File | What is in it |
|---|---|
| `src/syntax/lps_pddl.pl` | The reader (`pddl_read/2`: s-expressions, `;` comments, names folded to lower case), the domain and problem structures (`pddl_domain/2`, `pddl_problem/2`), the translation (`pddl_to_internal/4`), and the plan simulator (`pddl_plan_valid/4`) |
| `src/edges/lps_api.pl` | Pairing a problem with its domain (`is_pddl_problem/1`, `pddl_domain_file/3`, `pddl_declared_domain/2`, `pddl_defines_domain/2`); `convert_files/4`, which adds the planning trailer; `render_converted/5` and `origin_note/2`, which write the header |
| `src/syntax/lps_surface_write.pl` | Writing internal terms in the written form, with a round-trip check: if the text does not read back as the same terms, the editor shows the internal form and a `surface_fallback` warning |
| `src/edges/lps_cli.pl` | `run_command(pddl, …)`, `pddl_report/5` (the plan, the planner's statistics, the verdict) and `horizon_hint/1` |
| `src/core/lps_planner.pl` | The planner that every LPS program with `achieve` uses: `bfs`, `greedy` (h_add), `astar` (h_max), `auto`; nothing in it is specific to PDDL |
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

`quick` leaves out `logistics-p1`, which takes about three minutes. The run of
8 December 2026 (SWI-Prolog 10.1.12, Linux; planner as of commit `91d8f13` of
5 December): 17 of 17 translation checks, 14 of 14 plans valid, 12 of 12 shortest
plans found by A\*; 12 minutes in all, most of it `logistics-p1` and the A\* runs.

The simulator `pddl_plan_valid/4` evaluates the PDDL formulas directly and never
sees the translated terms, but it shares the reader and the helpers
`typed_list/2`, `object_types/3`, `literal_shape/1` and `literal_term/2` with the
translator. A mistake in reading PDDL text would therefore not be caught by it.
On 8 December 2026 the plans of the twelve STRIPS problems (all but the two
`lights` problems) were also replayed on pyperplan 2.1's own grounding, and all
were valid; pyperplan's breadth-first search gave the shortest lengths, which
agree with the `opt` column of the test and add 17 for `gripper-p2`. The replay
used this script, outside the repository:

```python
# usage: python validate.py DOMAIN PROBLEM PLAN   (PLAN = the output of ./lps pddl)
import sys
from pyperplan.planner import _parse, _ground
dom, prob, planfile = sys.argv[1:4]
task = _ground(_parse(dom, prob))
ops = {o.name: o for o in task.operators}
state = task.initial_state
steps = [l.strip() for l in open(planfile) if l.strip() and not l.startswith(';')]
for i, s in enumerate(steps):
    name = s.split(':', 1)[1].strip() if ':' in s.split('(')[0] else s
    op = ops.get(name)
    if op is None or not op.applicable(state):
        print(f"step {i}: {name}: not applicable"); sys.exit(1)
    state = op.apply(state)
print("valid" if task.goal_reached(state) else "goal not reached", len(steps), "steps")
```

The `opt` column of `tools/pddl_test.pl` still says `unknown` for `gripper-p2`; it
could now say 17, which A\* search finds with `--horizon 30` in about 10 seconds.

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
- **2026-12-08.** The guide rewritten; the cross-check with pyperplan 2.1; this
  file.
