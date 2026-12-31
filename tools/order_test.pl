/* order_test.pl — which goal goes first (docs/dev/semantics/selection-spec.md,
   SP1, SP4, SP6; docs/user/tutorials/how-lps-runs.md §5).

     ./myswipl.sh -q -g "consult('tools/order_test.pl')" -g "ordt:main" -t halt

   With LPS_LE2_LIB set, also the same programs in Logical English, and a
   constraint that starts with `it is not the case that`.
*/
:- module(ordt, [main/0]).
:- use_module('../src/lps').
:- use_module(library(lists)).

main :-
	findall(N-V, ( test(N, G), ( catch(G, E, ( print_message(error, E), fail )) -> V = pass ; V = fail ) ), Rs),
	forall(member(N-V, Rs), format('~w~t~60| ~w~n', [N, V])),
	findall(N, member(N-fail, Rs), Bad),
	length(Rs, T), length(Bad, B), P is T - B,
	format('~n=== order: ~w/~w ===~n', [P, T]),
	( B =:= 0 -> true ; halt(1) ).

test('the rule written first goes first', acts([eat, sleep], "", [eat, sleep])).
test('the other way round', acts([sleep, eat], "", [sleep, eat])).
test('a precondition decides, whatever the order of the rules',
     ( acts([sleep, eat], "false sleep, hungry.", [eat, sleep]),
       acts([eat, sleep], "false sleep, hungry.", [eat, sleep]) )).
test('order(lps1): the rule written last goes first',
     acts([eat, sleep], ":- lps_engine(reactive, [order(lps1)]).", [sleep, eat])).
test('goals that wait several cycles keep their order',
     queue("if waiting(P) at T then serve(P) from T2 to T3.")).
test('... also when the consequent starts with a condition',
     queue("if waiting(P) at T then waiting(P) at T2, serve(P) from T2 to T3.")).
test('a program of the LPS1 corpus opens in the order of LPS1',
     ( \+ exists_directory(legacy_lps1)
     ; lps_api:example_source('CLOUT_workshop/goat', Text), sub_string(Text, _, _, _, "order(lps1)") )).
test(Name, ( getenv('LPS_LE2_LIB', _) -> le_acts(File, Edit, Expected) ; true )) :-
	member(t(Name, File, Edit, Expected),
	       [ t('Logical English: eating and sleeping', 'examples/le/eating_and_sleeping.le', "%%"-"%%",
		   ['I_go_to_sleep', 'I_eat_something']),
		 t('... with the constraint that settles the order', 'examples/le/eating_and_sleeping.le',
		   "% it is not the case that\n%     I go to sleep\n%     and I am hungry."-
		   "it is not the case that\n    I go to sleep\n    and I am hungry.",
		   ['I_eat_something', 'I_go_to_sleep']) ]).

acts(Rules, Extra, Expected) :-
	findall(R, ( member(A, Rules), rule(A, R) ), Rs),
	atomics_to_string(["maxTime(4).\nfluents hungry, sleepy.\nactions eat, sleep.\n",
			   "initially hungry, sleepy.\neat terminates hungry.\n",
			   "sleep terminates sleepy.\nfalse eat, sleep.\n", Extra, "\n" | Rs], Text),
	text_acts(Text, '.lps', legacy, Expected).

rule(eat, "if hungry at T then eat from T2 to T3.\n").
rule(sleep, "if sleepy at T then sleep from T2 to T3.\n").

queue(Rule) :-
	atomics_to_string(["maxTime(9).\nfluents waiting(_), closed.\nevents opens.\nactions serve(_).\n",
			   "initially waiting(a), waiting(b), waiting(c), closed.\n",
			   "observe opens from 3 to 4.\nopens terminates closed.\n",
			   "serve(P) terminates waiting(P).\nfalse serve(_), closed.\n",
			   "false serve(X), serve(Y), X \\= Y.\n", Rule, "\n"], Text),
	text_acts(Text, '.lps', legacy, [opens, serve(a), serve(b), serve(c)]).

le_acts(File, Old-New, Expected) :-
	read_file_to_string(File, S0, [encoding(utf8)]),
	(   Old == New -> S = S0
	;   sub_string(S0, B, _, A, Old), sub_string(S0, 0, B, _, S1), sub_string(S0, _, A, 0, S2),
	    atomics_to_string([S1, New, S2], S)
	),
	text_acts(S, '.le', le, Expected).

text_acts(Text, Ext, Syntax, Expected) :-
	tmp_file_stream(text, Tmp0, St0), close(St0),
	atom_concat(Tmp0, Ext, Tmp),
	setup_call_cleanup(open(Tmp, write, St, [encoding(utf8)]), write(St, Text), close(St)),
	lps_cli:compile_with(Syntax, Tmp, [dc], P, Diags),
	delete_file(Tmp),
	lps_diag:diags_ok(Diags),
	run_actions(P, Expected).

run_actions(P, Actions) :-
	lps_session:lps_session_new(P, [dc], S0),
	lps_session:lps_session_run(S0, end, S1, _),
	lps_session:lps_session_trace(S1, Trace),
	findall(C-As, member(stage(events, C, As), Trace), Pairs0),
	msort(Pairs0, Pairs), pairs_values(Pairs, Lists), append(Lists, Found0),
	findall(A, ( member(X, Found0), ( X = happens(A, _, _) -> true ; A = X ) ), Actions0),
	( Actions0 == Actions -> true ; format('  got ~q~n', [Actions0]), fail ).
