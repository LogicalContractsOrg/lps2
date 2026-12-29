/* rkbook_test.pl — the gate of examples/collections/kowalski-book/.
 *
 * The twelve documents of the folder are examples of Kowalski's book, written
 * in Logical English for LPS. For every scenario of every document this gate
 * holds the whole list of events of the run, cycle by cycle, and what is true
 * (or not) at some cycle: the point of the example. A document, or a scenario of
 * one, that has no line here is a failure.
 *
 *   LPS_LE2_LIB=/LogicalEnglish2 ./myswipl.sh -q \
 *       -g "consult('tools/rkbook_test.pl')" -g "rkbook_test:main" -t halt
 */

:- module(rkbook_test, [main/0]).

:- use_module(library(lists)).
:- use_module(library(apply)).
:- use_module(library(readutil)).
:- use_module('../src/lps').
:- use_module('../src/core/lps_session').
:- use_module('../src/core/lps_diag').
:- use_module('../src/edges/lps_cli', []).
:- use_module('../src/edges/lps_sandbox', [sandbox_check/2]).
:- use_module('../src/edges/lps_le').

folder('examples/collections/kowalski-book').

%!	run(?Document, ?Scenario, ?Events, ?Checks) is nondet.
%
%	Events: every event of the run, as Cycle-Term, the cycle being the one
%	in which it ends. Checks: holds(F, Cycle) or not(F, Cycle). Scenario is
%	`none` for a document that has no scenario.
run(underground, 'in a station',
    [3-fire_breaks_out, 4-'I_press_the_alarm_signal_button', 5-the_driver_stops_the_train],
    [holds(the_train_is_stopped, 10)]).
run(underground, 'between stations',
    [3-becomes_ill(mary), 4-'I_press_the_alarm_signal_button',
     5-the_train_continues_to(victoria), 6-the_driver_stops_the_train],
    [holds(the_train_is_in(victoria), 10), holds(the_train_is_stopped, 10)]).
%	The button pressed without an emergency: refused.
run(underground, 'no emergency', [], [not(the_driver_is_alerted, 10)]).

%	Bob's press is refused because of the penalty; the vandal's is not.
run(penalty, temptation,
    [4-presses_the_alarm_signal_button('the vandal')],
    [holds(is_liable_to_a_penalty_of_pounds('the vandal', 50), 8),
     not(is_liable_to_a_penalty_of_pounds(bob, 50), 8)]).
run(penalty, emergency,
    [2-the_emergency_begins, 3-presses_the_alarm_signal_button(bob)],
    [not(is_liable_to_a_penalty_of_pounds(bob, 50), 8)]).

run(fox_crow, 'the vain crow',
    [2-becomes_hungry('the fox'), 3-praises('the fox', 'the crow'), 4-sings('the crow'),
     5-picks_up('the fox', 'the cheese'), 6-eats('the fox', 'the cheese')],
    [not(has('the crow', 'the cheese'), 10), not(is_hungry('the fox'), 10)]).
run(fox_crow, 'the wise crow',
    [2-becomes_hungry('the fox'), 3-praises('the fox', 'the crow')],
    [holds(has('the crow', 'the cheese'), 10), holds(is_hungry('the fox'), 10)]).

%	The book's trace: forward, forward, right, stop.
run(louse, 'the stream of observations',
    [2-the_louse_sees(clear),
     3-the_louse_sees(clear), 3-the_louse_moves_forward,
     4-the_louse_sees(blocked), 4-the_louse_moves_forward,
     5-the_louse_sees(clear), 5-the_louse_gets_tired, 5-the_louse_turns_right,
     6-the_louse_stops],
    []).

%	The book's trace: forward, forward, right three times, report and right.
run(mars_explorer, none,
    [2-'I_go_to'([1,0]), 3-'I_go_to'([2,0]), 4-'I_turn_right', 5-'I_turn_right',
     6-'I_turn_right', 7-'I_report_life_at'([2,1]), 7-'I_turn_right'],
    [holds(my_place_is([2,0]), 7), holds('I_have_gone_to'([1,0]), 7)]).

run(hunger, 'food at hand',
    [3-becomes_hungry(mary), 4-picks_up(mary, 'the apple'), 5-eats(mary, 'the apple')],
    [not(is_hungry(mary), 10)]).
run(hunger, 'food comes later',
    [3-becomes_hungry(mary), 6-comes_near(mary, 'the bread'),
     7-picks_up(mary, 'the bread'), 8-eats(mary, 'the bread')],
    [holds(is_hungry(mary), 7), not(is_hungry(mary), 8)]).

run(umbrella, rain,
    [2-it_starts_to_rain, 3-'I_want_to_go_outside', 4-'I_take_an_umbrella'],
    [holds('I_am_outside', 6), not('I_am_wet', 6)]).
run(umbrella, 'no rain',
    [3-'I_want_to_go_outside', 4-'I_leave_without_an_umbrella'],
    [holds('I_am_outside', 6), not('I_am_wet', 6)]).

run(trolley, 'innocent john',
    [2-the_train_speeds_towards('the maintrack'), 3-pushes_the_sidetrack_button(mary),
     6-the_train_reaches_the_people],
    [holds(is_dead('the one person'), 8), not(is_dead('the five people'), 8), not(is_dead(john), 8)]).
run(trolley, 'threatening john',
    [2-the_train_speeds_towards('the maintrack'), 3-throws_in_front_of_the_train(bob, john),
     6-the_train_reaches_the_people],
    [holds(is_dead(john), 8), not(is_dead('the five people'), 8), not(is_dead('the one person'), 8)]).

run(violations, 'jones does his duty',
    [2-asks_for_help('the neighbour'), 3-goes_to_assist(jones, 'the neighbour'),
     4-tells_that_help_is_coming(jones, 'the neighbour')],
    [not(needs_help('the neighbour'), 8)]).
%	Jones may not say that help is coming: the observed call is refused.
run(violations, 'jones stays at home',
    [2-asks_for_help('the neighbour'), 5-complains_about('the neighbour', jones)],
    [holds(needs_help('the neighbour'), 8)]).

run(citizenship_time, 'three children',
    [2-is_born_in_to(ann, 'the uk', mary), 3-the_act_commences,
     4-is_born_in_to(john, 'the uk', mary), 5-is_born_in_to(pat, 'the uk', victor),
     6-settles_in_the_uk(victor), 8-applies_for_registration(pat),
     9-the_secretary_of_state_registers(pat), 10-renounces_british_citizenship(john)],
    [not(is_a_british_citizen(ann), 12),
     not(is_a_british_citizen(john), 3), holds(is_a_british_citizen(john), 4),
     holds(is_a_british_citizen(john), 9), not(is_a_british_citizen(john), 10),
     not(is_a_british_citizen(pat), 8), holds(is_a_british_citizen(pat), 12)]).

run(event_calculus, 'the book\'s story',
    [2-picks_up('the crow', 'the cheese'), 2-it_starts_raining,
     4-praises('the fox', 'the crow'), 6-sings('the crow'), 9-picks_up('the fox', 'the cheese')],
    [holds(has('the crow', 'the cheese'), 5), not(has('the crow', 'the cheese'), 9),
     holds(it_is_raining, 9)]).
run(event_calculus, 'the silent crow',
    [2-picks_up('the crow', 'the cheese'), 4-praises('the fox', 'the crow')],
    [holds(has('the crow', 'the cheese'), 9)]).

run(plan_generation, none,
    [2-the_fox_walks_to('the tree'), 3-the_fox_praises('the crow'),
     4-the_fox_picks_up('the cheese')],
    [holds(has('the fox', 'the cheese'), 8)]).

main :-
	(   lps_le_available(lib(_))
	->  true
	;   format('cannot run: set LPS_LE2_LIB to a LogicalEnglish2 checkout~n', []), halt(2)
	),
	format('~n=== Kowalski''s book, in Logical English for LPS ===~n~n', []),
	findall(R, one_run(R), Rs),
	findall(D-S, ( scenario_of(D, S), \+ run(D, S, _, _) ), Unknown),
	forall(member(D-S, Unknown), format('  FAIL  ~w / ~w: no line in this gate~n', [D, S])),
	include(==(ok), Rs, Oks),
	length(Rs, N), length(Oks, NOk),
	format('~n=== ~w/~w runs do what they claim ===~n', [NOk, N]),
	( NOk =:= N, Unknown == [] -> true ; halt(1) ).

%	Every document of the folder, with each of its scenarios (`none` when
%	it has no scenario).
scenario_of(Doc, Scenario) :-
	folder(Dir), atom_concat(Dir, '/*.le', Glob),
	expand_file_name(Glob, Files),
	member(File, Files),
	file_base_name(File, Base), file_name_extension(Doc, le, Base),
	read_file_to_string(File, Text, [encoding(utf8)]),
	split_string(Text, "\n", "", Lines),
	findall(S, ( member(L, Lines), string_concat("scenario ", R, L),
		     string_concat(S0, " is:", R), atom_string(S, S0) ), Ss),
	( Ss == [] -> Scenario = none ; member(Scenario, Ss) ).

one_run(Result) :-
	run(Doc, Scenario, Events, Checks),
	(   catch(problems(Doc, Scenario, Events, Checks, Ps), E, Ps = [E])
	->  true
	;   Ps = [did_not_run]
	),
	(   Ps == []
	->  Result = ok, format('  ok    ~w / ~w~n', [Doc, Scenario])
	;   Result = failed, format('  FAIL  ~w / ~w~n', [Doc, Scenario]),
	    forall(member(P, Ps), format('          ~q~n', [P]))
	).

problems(Doc, Scenario, Expected, Checks, Problems) :-
	folder(Dir), format(atom(Path), '~w/~w.le', [Dir, Doc]),
	(   Scenario == none
	->  compiled(Path, P)
	;   lps_le_with_scenario(Scenario, compiled(Path, P))
	),
	lps_session_new(P, [dc], S0),
	lps_session_run(S0, end, S, Trace),
	lps_session_status(S, Status),
	findall(C-E, ( member(stage(events, C, Es), Trace), member(E, Es) ), Happened),
	msort(Happened, H), msort(Expected, X),
	findall(Pb,
		(   Status \= success(_), Status \== success, Pb = status(Status)
		;   H \== X, Pb = events(H)
		;   member(Ch, Checks), \+ check(Ch, Trace), Pb = Ch
		),
		Problems).

%	Compiled with nothing to report, except that a document with several
%	scenarios says so; and accepted by the sandbox of the server.
compiled(Path, P) :-
	lps_cli:compile_source(le, Path, [], P, Diags),
	exclude([diag(_, lps_several_scenarios, _, _, _)]>>true, Diags, Rest),
	( Rest == [] -> true ; throw(diagnostics(Rest)) ),
	sandbox_check(P, Refusals),
	( Refusals == [] -> true ; throw(sandbox(Refusals)) ).

check(holds(F, C), Trace) :- state(Trace, C, Fs), memberchk(F, Fs).
check(not(F, C), Trace) :- state(Trace, C, Fs), \+ memberchk(F, Fs).

%	The empty state has no `fluents` item in the trace.
state(Trace, C, Fs) :-
	( member(stage(fluents, C, Fs0), Trace) -> Fs = Fs0 ; Fs = [] ).
