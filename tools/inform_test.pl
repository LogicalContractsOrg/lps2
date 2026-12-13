/* inform_test.pl — the phase-4 gate of docs/project/plans/InformPlan.md.
 *
 * Eleven Inform 7 programs (examples/if/inform/, see NOTICE.md) go through
 * src/syntax/lps_inform.pl into Logical English stories on the library,
 * written to build/inform_out/ beside a copy of world.le. Each is then run
 * as a story and checked three ways:
 *
 *   1. it compiles and its `Test me with` script runs to `success`;
 *   2. its initial state holds the facts read by hand from the assertions
 *      (§IV.5: the oracle is specified before the transpiler is trusted);
 *   3. where a hand-written story of the same program exists and the
 *      program has no rules of its own, the event sequence equals the one
 *      the hand-written story was checked against Inform's transcript with.
 *
 *   LPS_LE2_LIB=/LogicalEnglish2 tools/inform_test.sh        # one program per process
 *   LPS_LE2_LIB=/LogicalEnglish2 ./myswipl.sh -q -g "consult('tools/inform_test.pl')" -g "inform_test:main" -t halt
 *
 * The shell script is the one to run: all eleven in one process want more
 * memory than a small container has. It also runs `regressions/0`, the
 * checks of sentences no sample program is needed for: a table, a scene, a
 * text substitution, `nowhere`, and the name a converted story gets.
 */

:- module(inform_test, [main/0, one/1, regressions/0]).

:- use_module(library(lists)).
:- use_module(library(apply)).
:- use_module('../src/lps').
:- use_module('../src/core/lps_session').
:- use_module('../src/core/lps_program').
:- use_module('../src/core/lps_diag').
:- use_module('../src/edges/lps_cli').
:- use_module('../src/syntax/lps_inform').

outdir('build/inform_out').

%!	expect(?Source, ?InitialFluents, ?TimelessFacts, ?HandWritten)
%
%	What the assertions say, read by hand. HandWritten names the story in
%	examples/if/ whose recorded events the generated one must reproduce, or
%	`none` when the program has rules the front end does not translate.
expect('ImplicitConnections', [in(player, temple)],
       [is_a_room(temple), is_a_room(approach), is_a_room(sphinx),
	from_goes_to(north, temple, approach), from_goes_to(east, temple, sphinx)],
       implicit_connections).
expect('NothingAsTerm', [in(player, home), carries(player, box), in(banana, box), in(peach, box)],
       [is_a_room(home)],
       nothing_as_term).
expect('NegatedRP', [in(player, start), in(jewel_box, start), closed(jewel_box),
		     in(broken_box, start), closed(broken_box), in(secret_box, start), closed(secret_box)],
       [is_a_container(jewel_box), is_openable(jewel_box), is_a_container(broken_box),
	is_a_container(secret_box)],
       negated_rp).
expect('NPCGoingTwistily', [in(thief, twisty_passage), in(player, twisted_passage)],
       [is_a_room(twisty_passage), is_a_room(twisted_passage),
	from_goes_to(east, twisted_passage, twisty_passage), from_goes_to(east, twisty_passage, twisted_passage)],
       none).
expect('Regarding', [in(player, foo), in(torch, foo), in(banana, foo), in(grapes, foo)],
       [is_a_room(foo)], none).
expect('GoingSouthIn', [in(player, home)],
       [is_a_room(home), is_a_room(garden), from_goes_to(south, home, garden)], none).
expect('TakingInventory', [in(player, place), in(inventory, place)], [is_a_room(place)], none).
expect('C9SceneEndSequence', [in(player, home), in(cube, home), in(ball, home)], [is_a_room(home)], none).
expect('IQTest', [in(player, donut_shop), in(ogg, donut_shop), in(case, donut_shop), closed(case),
		  locked(case), in(cake_donuts, case), carries(ogg, silver_key), wears(ogg, nametag)],
       [is_a_room(donut_shop), is_a_person(ogg), is_a_container(case), is_openable(case),
	is_lockable(case), the_key_of_is(case, silver_key), is_edible(cake_donuts)],
       none).
expect('BostonCream', [in(player, donut_shop), in(ogg, donut_shop), in(case, donut_shop), closed(case),
		       locked(case), in(cake_donuts, case), in(jelly_donuts, case), in(apple_fritters, case),
		       in(mesh_basket, donut_shop), closed(mesh_basket), in(silver_key, mesh_basket)],
       [is_a_container(case), is_enterable(case), is_fixed_in_place(case), the_key_of_is(case, silver_key),
	is_a_container(mesh_basket), is_openable(mesh_basket)],
       none).
expect('MRE', [in(player, base_camp_larder), in(apple, base_camp_larder), in(candy_bar, base_camp_larder),
	       in(large_plate_of_pasta, base_camp_larder)],
       [is_a_room(base_camp_larder)], none).

main :-
	regressions,
	format('~n=== Phase 4: Inform assertions as stories ===~n~n', []),
	(   getenv('LPS_LE2_LIB', _) -> true
	;   format('LPS_LE2_LIB is not set: the stories are Logical English.~n', []), halt(1)
	),
	prepare,
	findall(R, ( expect(S, Fs, Ts, Hand), once(check_one(S, Fs, Ts, Hand, R)) ), Rs),
	include(==(ok), Rs, Oks),
	length(Rs, N), length(Oks, NOk),
	format('~n=== ~w/~w Inform programs translate, run and hold their assertions ===~n', [NOk, N]),
	( NOk =:= N -> true ; halt(1) ).

%!	one(+Source) is det.
%
%	One program, for a shell loop that runs each in its own process — the
%	eleven translations through LE2 in one process want more memory than a
%	small container has.
one(Source) :-
	prepare,
	expect(Source, Fs, Ts, Hand),
	once(check_one(Source, Fs, Ts, Hand, R)),
	( R == ok -> true ; halt(1) ).

%	The stories include the interactive-fiction library, world.le and (since
%	stories keep time in turns) turns.le: both go beside them.
prepare :-
	outdir(Dir), make_directory_path(Dir),
	forall(member(Lib, ['world.le', 'turns.le']),
	       ( atomic_list_concat(['examples/if/', Lib], From),
		 atomic_list_concat([Dir, '/', Lib], To),
		 read_file_to_string(From, Text, [encoding(utf8)]),
		 write_text(To, Text) )).

write_text(File, Text) :-
	setup_call_cleanup(open(File, write, S, [encoding(utf8)]), write(S, Text), close(S)).

check_one(Source, Fluents, Timeless, Hand, R) :-
	atomic_list_concat(['examples/if/inform/', Source, '.ni'], Path),
	inform_to_le(Path, LE, Companion, Diags),
	lps_inform:story_name(Source, Name),
	outdir(Dir),
	atomic_list_concat([Dir, '/', Name, '.le'], LEFile),
	atomic_list_concat([Dir, '/', Name, '.lps'], CFile),
	write_text(LEFile, LE), write_text(CFile, Companion),
	length(Diags, ND),
	(   catch(trace_of(LEFile, P, Trace, Status), E, ( Status = E, Trace = [], P = none ))
	->  true
	;   Status = failed_to_run, Trace = [], P = none
	),
	(   Status \== success
	->  R = failed, format('  FAIL  ~w~t~26| ~q~n', [Source, Status])
	;   missing_initial(Trace, Fluents, MF),
	    missing_timeless(P, Timeless, MT),
	    ( Hand == none -> HandOk = true ; hand_matches(Trace, Hand, HandOk) ),
	    (   MF == [], MT == [], HandOk == true
	    ->  R = ok, format('  ok    ~w~t~26| ~w diagnostics~n', [Source, ND])
	    ;   R = failed,
		format('  FAIL  ~w~t~26| missing initial ~q, missing timeless ~q, hand-written ~w~n',
		       [Source, MF, MT, HandOk])
	    )
	).

trace_of(Path, P, Trace, Status) :-
	lps_cli:compile_source(le, Path, [], P, Diags),
	( diags_ok(Diags) -> true ; throw(diagnostics(Diags)) ),
	lps_session_new(P, [dc], S0),
	lps_session_run(S0, end, S, Trace),
	lps_session_status(S, Status).

%	No lambdas here: yall copies a lambda's free variables, and a check
%	against a copied Init or P is a check against nothing.
missing_initial(Trace, Fluents, Missing) :-
	( memberchk(stage(fluents, 0, Init0), Trace) -> true ; Init0 = [] ),
	same_names(Init0, Init),
	findall(F, ( member(F, Fluents), \+ memberchk(F, Init) ), Missing).

%	A fact read by hand names a thing as `silver_key`; the story may say
%	`the silver key` (names_as_words): the fact is asked under that name.
missing_timeless(P, Facts, Missing) :-
	findall(F, ( member(F, Facts), story_names(F, F1), \+ catch(p_call(P, F1), _, fail) ), Missing).

story_names(T0, T) :-
	(   atom(T0), lps_inform:word_name(T0, T1) -> T = T1
	;   compound(T0) -> T0 =.. [F|As0], maplist(story_names, As0, As), T =.. [F|As]
	;   T = T0
	).

%	A thing named the way a hand-written story names it (`'the jewel box'`,
%	a constant with its article, since 22108df) and the way the Inform front
%	end does (`jewel_box`) is the same thing: compare the names as the front
%	end writes them.
same_names(T0, T) :-
	(   atom(T0)
	->  (   atom_concat('the ', Rest, T0) -> true ; Rest = T0 ),
	    atomic_list_concat(Parts, ' ', Rest),
	    atomic_list_concat(Parts, '_', T)
	;   compound(T0)
	->  T0 =.. [F|As0], maplist(same_names, As0, As), T =.. [F|As]
	;   is_list(T0)
	->  maplist(same_names, T0, T)
	;   T = T0
	).

%	The hand-written story's recorded events, cycle for cycle.
hand_matches(Trace, Hand, Ok) :-
	atomic_list_concat(['examples/if/expected/', Hand, '.pl'], Path),
	read_file_to_terms(Path, Terms, []),
	findall(C-Is, ( member(events(C, Is0), Terms), same_names(Is0, Is) ), Expected),
	findall(C-Is, ( member(stage(events, C, Is0), Trace), Is0 \== [], same_names(Is0, Is) ), Got),
	(   same_events(Got, Expected) -> Ok = true
	;   first_difference(Got, Expected, Ok)
	).

same_events(A, B) :-
	length(A, N), length(B, N),
	forall(nth1(I, A, C-Is), ( nth1(I, B, C-Js), msort(Is, S1), msort(Js, S2), S1 =@= S2 )).

first_difference(A, B, differs(cycle(C), got(Is), expected(Js))) :-
	nth1(I, A, C-Is), ( nth1(I, B, _-Js) -> true ; Js = none ),
	\+ ( nth1(I, B, C-Js), msort(Is, S1), msort(Js, S2), S1 =@= S2 ), !.
first_difference(A, B, length(got(NA), expected(NB))) :- length(A, NA), length(B, NB).

		 /*******************************
		 *	    regressions		*
		 *******************************/

%!	regressions is det.
%
%	Sentences checked one by one, each written to build/inform_out/ as a
%	small source. Halts with 1 when one fails.
regressions :-
	format('~n=== Inform front end: regressions ===~n~n', []),
	prepare,
	findall(R, ( regression(Name, Goal), run_regression(Name, Goal, R) ), Rs),
	include(==(ok), Rs, Oks),
	length(Rs, N), length(Oks, NOk),
	format('=== ~w/~w regression checks ===~n', [NOk, N]),
	( NOk =:= N -> true ; halt(1) ).

run_regression(Name, Goal, R) :-
	(   catch(Goal, E, ( print_message(error, E), fail ))
	->  R = ok, format('  ok    ~w~n', [Name])
	;   R = failed, format('  FAIL  ~w~n', [Name])
	).

source(Stem, Text, Path) :-
	outdir(Dir),
	atomic_list_concat([Dir, '/', Stem, '.ni'], Path),
	write_text(Path, Text).

translate(Stem, Text, LE, Companion, Diags) :-
	source(Stem, Text, Path),
	inform_to_le(Path, LE, Companion, Diags).

has_diag(Diags, Code, What, Words) :-
	member(diag(warning, Code, _, M, _), Diags),
	( What == any -> true ; format(atom(W), '(~w)', [What]), sub_atom(M, _, _, _, W) ),
	sub_atom(M, _, _, _, Words), !.

regression('a number property is a fluent, its definition an intensional fluent', (
	translate(numbers, "The Shop is a room. Ogg is a man in the Shop.\n\nOgg has a number called hunger. The hunger of Ogg is 3.\n\nDefinition: Ogg is hungry if the hunger of Ogg is greater than 2.\n", LE, _, Ds),
	sub_string(LE, _, _, _, "the hunger of *a thing* is *a number*; 0 by default."),
	sub_string(LE, _, _, _, "ogg is hungry at a time if\n    the hunger of ogg > 2."),
	sub_string(LE, _, _, _, "and the hunger of ogg is 3"),
	\+ has_diag(Ds, inform_rule, any, 'hunger') )).
regression('a serial comma, a name by its first word, a lock by its matching key', (
	translate(serial, "The Shop is a room. A case is a closed locked lockable openable container in the Shop. The case contains some cake donuts and some apple fritters. The cake donuts, the jelly donuts, and the apple fritters are edible. The matching key of the case is a silver key. The silver key is in a mesh basket. The mesh basket is closed and openable. It is in the Shop.\n\nTest me with \"open mesh / take key / unlock case / lock case\".\n", LE, _, _),
	sub_string(LE, _, _, _, "the apple fritters is edible."),
	\+ sub_string(LE, _, _, _, "and_the"),
	sub_string(LE, _, _, _, "the command is to open the mesh basket"),
	sub_string(LE, _, _, _, "the command is to unlock case with the silver key"),
	sub_string(LE, _, _, _, "the command is to lock case with the silver key") )).
%	A name of several words is written as words (review 5, I3), unless one
%	of its words is a word of the library's sentences.
regression('a name of several words is words, unless a word of it is the library\'s', (
	translate(names, "The Base Camp Larder is a room. A large plate of pasta is here. The silver key is here.\n", LE, _, _),
	sub_string(LE, _, _, _, "the base camp larder is a room."),
	sub_string(LE, _, _, _, "large_plate_of_pasta is in the base camp larder"),
	sub_string(LE, _, _, _, "the silver key is in the base camp larder") )).
regression('a table is reported as a table', (
	translate(table, "The Hall is a room.\n\nTable of Answers\nquestion\tanswer\n\"why\"\t\"because\"\n\nTest me with \"look\".\n", _, _, Ds),
	has_diag(Ds, inform_rule, table, 'Table of Answers') )).
regression('a scene and its begins/ends sentences add nothing to the world', (
	translate(scenes, "Home is a room. The ball is here.\n\nOpening is a scene. Opening begins when play begins. Opening ends happily when the player carries the ball.\n", LE, _, Ds),
	has_diag(Ds, inform_rule, scene, 'Opening is a scene'),
	has_diag(Ds, inform_rule, scene, 'Opening ends happily when'),
	\+ sub_string(LE, _, _, _, "when_the_player"),
	\+ sub_string(LE, _, _, _, "carries ball") )).
regression('a sentence with a condition is not an assertion', (
	translate(conditions, "Home is a room. The lamp is here.\n\nThe lamp is lit when the player carries the lamp.\n", LE, _, Ds),
	has_diag(Ds, inform_rule, condition, 'The lamp is lit when'),
	\+ sub_string(LE, _, _, _, "is lit") )).
regression('square brackets are comments outside quotes and substitutions inside', (
	translate(substitutions, "The Cellar is a room. \"It is dark[if the lamp is lit], but not now[end if]. A sign says 'KEEP OUT'. Use [bracket]crowbar[close bracket].\" [A comment, [nested] too.] The lamp is in the Cellar.\n", _, Companion, Ds),
	sub_string(Companion, _, _, _, "It is dark[if the lamp is lit], but not now[end if]."),
	sub_string(Companion, _, _, _, "A sign says \\\"KEEP OUT\\\"."),
	sub_string(Companion, _, _, _, "Use [crowbar]."),
	\+ sub_string(Companion, _, _, _, "comment"),
	%  the list names the two kept, and not [bracket], which was rendered
	has_diag(Ds, inform_substitution, any, 'not evaluated: [if the lamp is lit], [end if] — ') )).
regression('names and properties are not special-cased to the samples', (
	translate(kinds, "The Pantry is a room.\n\nFruit is a kind of thing. Fruit has a number called ripeness. The ripeness of a fruit is usually 3. A person can be sleepy or alert. The gong count is 7.\n\nThe Pantry contains a pear. The pear is fruit.\n", LE, _, Ds),
	has_diag(Ds, inform_rule, property, 'Fruit has a number called ripeness'),
	has_diag(Ds, inform_rule, property, 'The ripeness of a fruit is usually 3'),
	has_diag(Ds, inform_rule, property, 'A person can be sleepy or alert'),
	has_diag(Ds, inform_rule, property, 'The gong count is 7'),
	\+ has_diag(Ds, _, any, 'Fruit is a kind of thing'),
	\+ has_diag(Ds, _, any, 'The pear is fruit'),
	sub_string(LE, _, _, _, "pear is in pantry"),
	\+ sub_string(LE, _, _, _, "gong") )).
regression('nowhere is no way, not a room', (
	Src = "The Hall is a room. The Study is east of the Hall. West of the Study is nowhere.\n\nTest me with \"e / w\".\n",
	translate(nowhere_way, Src, LE, Companion, _),
	\+ sub_string(LE, _, _, _, "nowhere is a room"),
	\+ sub_string(LE, _, _, _, "goes to nowhere"),
	sub_string(LE, _, _, _, "west from study goes nowhere."),
	outdir(Dir),
	lps_inform:story_name(nowhere_way, Name),
	atomic_list_concat([Dir, '/', Name, '.le'], LEFile),
	atomic_list_concat([Dir, '/', Name, '.lps'], CFile),
	write_text(LEFile, LE), write_text(CFile, Companion),
	trace_of(LEFile, _, Trace, success),
	last_fluents(Trace, Fs),
	memberchk(in(player, study), Fs) )).
regression('a converted story is not named like a hand-written one', (
	forall(( expect(Source, _, _, _), lps_inform:story_name(Source, Name) ),
	       ( atomic_list_concat(['examples/if/', Name, '.le'], Hand), \+ exists_file(Hand) )),
	lps_inform:story_name('IQTest', N1), N1 == iqtest_ni )).

last_fluents(Trace, Fs) :-
	findall(C-F, member(stage(fluents, C, F), Trace), Pairs),
	last(Pairs, _-Fs).
