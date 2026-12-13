/* pddl_le_test.pl — PDDL as Logical English for LPS (MigrationsRenewalPlan,
 * review 5, P1).
 *
 * For each domain/problem pair of tools/pddl_test.pl (logistics-p1 left out:
 * it does not finish there either), `lps pddl DOMAIN PROBLEM --le` writes a
 * Logical English story; the story is compiled and run as Logical English,
 * and the actions it takes, with their names put back as the PDDL writes
 * them, go to the same independent simulator as the PDDL gate
 * (lps_pddl:pddl_plan_valid/4), which reads only the PDDL.
 *
 *   LPS_LE2_LIB=<LE2 folder> ./myswipl.sh -q -g "consult('tools/pddl_le_test.pl')" -g "pddl_le_test:main" -t halt
 *
 * The stories are written to build/pddl_le/.
 */

:- module(pddl_le_test, [main/0]).

:- use_module(library(lists)).
:- use_module(library(apply)).
:- use_module(library(filesex)).
:- use_module('../src/lps').
:- use_module('../src/core/lps_session').
:- use_module('../src/core/lps_diag').
:- use_module('../src/edges/lps_cli').
:- use_module('../src/syntax/lps_pddl').
:- use_module(pddl_test, []).

outdir('build/pddl_le').

main :-
	outdir(Dir), make_directory_path(Dir),
	format('~n=== PDDL as Logical English for LPS: the story plans, the PDDL simulator judges ===~n~n', []),
	findall(R, ( pddl_test:problem(D, P, H, _), P \== 'logistics-p1', one(D, P, H, R) ), Rs),
	include(==(ok), Rs, Oks), length(Rs, N), length(Oks, NOk),
	format('~n=== ~w of ~w stories plan validly ===~n', [NOk, N]),
	( NOk =:= N -> true ; halt(1) ).

one(D, P, H, R) :-
	atomic_list_concat(['examples/planning/', D, '.pddl'], DF),
	atomic_list_concat(['examples/planning/', P, '.pddl'], PF),
	outdir(Dir), lps_pddl:underscore_names(P, PU),
	atomic_list_concat([Dir, '/', PU, '.le'], LEFile),
	(   catch(story_plan(DF, PF, H, LEFile, Plan), E, ( format(string(M), '~q', [E]), Plan = error(M) ))
	->  true
	;   Plan = none
	),
	(   Plan = error(Msg) -> R = failed, format('  FAIL  ~w~t~22| ~w~n', [P, Msg])
	;   Plan == none -> R = failed, format('  FAIL  ~w~t~22| no plan~n', [P])
	;   pddl_plan_valid(DF, PF, Plan, V), length(Plan, Steps),
	    (   V == valid -> R = ok, format('  ok    ~w~t~22| ~w steps, valid~n', [P, Steps])
	    ;   R = failed, format('  FAIL  ~w~t~22| ~w steps: ~q~n', [P, Steps, V])
	    )
	).

%	The story, as `lps pddl --le` writes it, run as Logical English; its
%	actions (one cycle's list each), named as in the PDDL.
story_plan(DF, PF, H, LEFile, Plan) :-
	pddl_to_internal(DF, PF, Terms0, _),
	MT is H + 4,
	append(Terms0,
	       [t((:- lps_engine(planning, [search(auto), horizon(H), max_concurrency(1)])), src(DF, 1, 0, pddl)),
		t(maxTime(MT), src(DF, 1, 0, pddl))],
	       Terms),
	lps_cli:pddl_as_le(DF, PF, Terms, [out(LEFile)]),
	lps_cli:compile_source(le, LEFile, [], Program, Diags),
	( diags_ok(Diags) -> true ; throw(compile_failed(Diags)) ),
	lps_session_new(Program, [dc], S0),
	lps_session_run(S0, end, _, Trace),
	pddl_names(DF, PF, Map),
	findall(Items, ( member(stage(events, C, Items0), Trace), Items0 \== [], C > 1,
			 maplist(back_names(Map), Items0, Items) ), Plan),
	Plan \== [].

%	underscore name -> PDDL name, for every atom of the two files with a
%	hyphen in it.
pddl_names(DF, PF, Map) :-
	pddl_read(DF, DS), pddl_read(PF, PS),
	findall(U-A, ( ( sub_term(A, DS) ; sub_term(A, PS) ), atom(A),
		       lps_pddl:underscore_names(A, U), U \== A ), Map0),
	sort(Map0, Map).

back_names(Map, T0, T) :-
	(   atom(T0), memberchk(T0-A, Map) -> T = A
	;   compound(T0) -> T0 =.. [F0|As0], back_names(Map, F0, F), maplist(back_names(Map), As0, As), T =.. [F|As]
	;   T = T0
	).
