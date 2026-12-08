/* lps_planner.pl — declarative planning mode (§I.7).

   The claim §I.7 makes, and this module implements:

   > Planning is not a dialect. It is a search strategy over unchanged LPS.
   > Same program, same constraints, same causal laws — the only difference is
   > whether an unreducible goal falls through to hand-written decomposition or
   > to the planner.

   So there is exactly one new construct, `achieve`, and *no* new semantics for
   `false`. The planner consumes the denials the reactive engine already
   consumes; it does not reinterpret them.

   The four-way static classification of §I.7.4 is what makes the search
   tractable rather than a generate-and-test:

     actions only                     → prune action *sets* (interference)
     one action + current fluents     → applicability; generate, don't filter
     fluents at the result state      → prune successor states
     anything else                    → test-and-reject after generation

   The fourth row is the correctness backstop: whatever the analysis cannot
   classify is still checked, just later and more expensively.

   The non-obvious part is that **LPS cycles allow several actions at once**
   — the goat trace has `row(south,north)` and `transport(goat,south,north)`
   in the same cycle — so this is not STRIPS. Each search step chooses a *set*
   of actions that is individually applicable, jointly non-interfering, and
   whose resulting state satisfies every prospective constraint. Branching is
   over subsets.

   §I.7.5 is the integration decision, and it is what keeps `.lpst` testing
   working for planned programs: the planner does not replace the cycle. It
   produces a list of action sets, one per cycle, and those are handed to the
   ordinary cycle as goals with pinned times. Preconditions and integrity
   constraints are then applied by the engine exactly as they are for a
   hand-written program, and an execution-time failure surfaces normally
   (§I.7.6 decides what to do about it).
*/

:- module(lps_planner, [
	plan_for/4,              % +Program, +Goals, +Options, -Plan
	plan_goals/2,            % +Program, -Goals
	plan_to_session_goals/4, % +Plan, +StartTime, +Options, -Goals
	classify_denials/2,      % +Program, -Classified
	planning_mode/1,         % +Program
	plan_summary/2,          % +Trace, -Text
	plan_summary_short/2     % +Trace, -Text
	]).

:- use_module(library(lists)).
:- use_module(library(apply)).
:- use_module(library(assoc)).
:- use_module(library(heaps)).
:- use_module(lps_ops).
:- use_module(lps_store).
:- use_module(lps_diag, [catch_or_fail/1]).
:- use_module(lps_program).
:- use_module(lps_terms).
:- use_module(lps_query).

%!	planning_mode(+Program) is semidet.
planning_mode(P) :- prog_setting(P, engine, planning).

%!	plan_goals(+Program, -Goals) is semidet.
%
%	The conjunction of fluents an `achieve` asks for.
plan_goals(P, Goals) :-
	prog_module(P, M),
	catch_or_fail(M:achieve(Goals)).

		 /*******************************
		 *   static denial classification *
		 *******************************/

%!	classify_denials(+Program, -Classified) is det.
%
%	Classified is a list of `denial(Kind, Conditions)` with Kind one of
%	`interference`, `applicability(ActionTemplate)`, `prospective` or
%	`other`. The classification is *static* — it depends on the shape of the
%	clause, not on any state — so it is computed once per program.
classify_denials(P, Classified) :-
	findall(denial(Kind, Conds),
		( p_d_pre(P, Conds), denial_kind(Conds, Kind) ),
		Classified).

denial_kind(Conds, Kind) :-
	findall(A, member(happens(A, _, _), Conds), Actions),
	findall(holds(F, T), member(holds(F, T), Conds), Fluents),
	length(Actions, NA),
	(   NA >= 2, Fluents == []
	->  Kind = interference
	;   NA =:= 1, Fluents \== [], prospective_conditions(Conds)
	->  Kind = prospective
	;   NA =:= 0, Fluents \== [], prospective_conditions(Conds)
	->  Kind = prospective
	;   NA =:= 1, Actions = [A]
	->  Kind = applicability(A)
	;   NA >= 2
	->  Kind = interference
	;   Kind = other
	).

%	The prospective form of §0.5: a fluent whose time is the *end* of an
%	action interval, i.e. the state the action would produce.
prospective_conditions(Conds) :-
	member(happens(_, _, Next), Conds),
	member(holds(_, T), Conds),
	T == Next, !.
prospective_conditions(Conds) :-
	\+ member(happens(_, _, _), Conds),
	member(holds(_, _), Conds).

%!	denial_index(+Program, -Index) is det.
%
%	The classified denials, arranged for the questions the search asks
%	thousands of times: Index is dn(App, Positive, Interference, Prospective,
%	Reqs). App and Positive map Name/Arity of an action to its applicability
%	denials (Positive: only those that are positive preconditions, for the
%	relaxation); Reqs maps Name/Arity to the condition lists of every denial
%	that mentions such an action, for binding an action from its
%	requirements. Before the review every check walked, and copied, the
%	whole list of denials.
denial_index(P, dn(App, Pos, Interf, Prosp, Reqs)) :-
	classify_denials(P, Classified),
	findall(K-denial(T, C),
		( member(denial(applicability(T), C), Classified), action_key(T, K) ),
		AppPairs),
	group_index(AppPairs, App),
	findall(K-denial(T, C),
		( member(K-denial(T, C), AppPairs), positive_precondition(P, C) ),
		PosPairs),
	group_index(PosPairs, Pos),
	findall(C, member(denial(interference, C), Classified), Interf),
	findall(C, member(denial(prospective, C), Classified), Prosp),
	findall(K-C,
		( p_d_pre(P, C), member(happens(A, _, _), C), action_key(A, K) ),
		ReqPairs0),
	sort(ReqPairs0, ReqPairs),       % one entry per denial and action name
	group_index(ReqPairs, Reqs).

action_key(A, N/Ar) :- nonvar(A), functor(A, N, Ar).

group_index(Pairs, Assoc) :-
	msort(Pairs, Sorted),
	group_pairs_by_key(Sorted, Grouped),
	list_to_assoc(Grouped, Assoc).

indexed(Assoc, A, Items) :-
	action_key(A, K), get_assoc(K, Assoc, Items), !.
indexed(_, _, []).

%	A positive precondition: no condition asks that a fluent *hold*, and every
%	fluent it asks to be present is one the state stores. An intensional
%	fluent is computed, possibly through a negation: blocks.lps defines
%	`clear(X)` as `not covered(X)`, and in a relaxed layer, which only grows,
%	more blocks are covered, so `clear` becomes *false*. Such a condition is
%	not monotone in the layers and is left out of the relaxation.
positive_precondition(P, Conds) :-
	\+ ( member(holds(F, _), Conds), F \= not(_) ),
	\+ ( member(holds(not(F), _), Conds), computed_condition(P, F) ).

computed_condition(P, F) :- is_list(F), !, member(G, F), computed_condition(P, G).
computed_condition(P, F) :- nonvar(F), p_intensional(P, F).

		 /*******************************
		 *	     the search	*
		 *******************************/

%!	plan_for(+Program, +Goals, +Options, -Plan) is semidet.
%
%	Plan is a list of action sets, one per cycle.
%
%	Two searches (§I.7.4 stages 1 and 2), chosen by the `search/1` option:
%
%	  * `bfs` — breadth-first. Complete and **optimal in plan length**, and
%	    hopeless past a dozen steps: the frontier is b^d.
%	  * `greedy` — greedy best-first on the delete-relaxation heuristic
%	    below. Not optimal, occasionally a few steps long, and the only one
%	    of the two that finishes on a problem like `examples/start/blocks.lps`.
%	  * `astar` — A* on h_max over the same relaxation. Optimal in plan
%	    length, like BFS, because h_max never overestimates the number of
%	    cycles still needed; and informed, so it reaches plans BFS cannot.
%	  * `auto` (the default) — BFS under a node budget, then greedy if the
%	    budget runs out. Optimal where optimality is affordable.
%
%	`nodes(N)` sets the budget; `search(bfs)`, `search(greedy)` and
%	`search(astar)` are unbudgeted.
%
%	A planning specialist's review (docs/project/reviews/
%	PlanningSpecialistReview.md) found the time going to the bookkeeping, not
%	to the problems: a visited *list* searched with a sort per comparison, a
%	queue extended with append/3, an open list re-sorted after every
%	expansion, and every candidate action checked against every denial. The
%	visited set is now an AVL tree keyed by the sorted state, the queue is a
%	two-list queue, the open lists are pairing heaps, and the denials are
%	indexed by the name and arity of their action (denial_index/3). The
%	successor relation is unchanged, so are the plans BFS finds.
plan_for(P, Goals, Options, Plan) :-
	horizon(Options, Horizon),
	st_state_list(State0),
	denial_index(P, Denials),
	save_store_state(Saved),
	max_concurrency(Options, MaxC),
	Cfg = cfg(Horizon, MaxC),
	statistics(cputime, T0),
	reset_counters,
	setup_call_cleanup(
	    b_setval('$lps_plan_denials', Denials),
	    (   search_with(Options, P, State0, Goals, Denials, Cfg, Plan)
	    ->  record_stats(T0, found(Plan))
	    ;   record_stats(T0, none), fail
	    ),
	    ( b_setval('$lps_plan_denials', []), restore_store_state(Saved) )).

/* The numbers every planning paper reports: states expanded (taken off the
   frontier and their successors computed), states generated (new successors
   kept), the plan's length and the CPU time. One `plan_stats/1` record in the
   trace per search; the CLI prints it and the IDE's status line shows it. */
reset_counters :-
	flag(lps_plan_expanded, _, 0),
	flag(lps_plan_generated, _, 0).

count(Which) :- flag(Which, N, N + 1).
count(Which, K) :- flag(Which, N, N + K).

record_stats(T0, Outcome) :-
	statistics(cputime, T1),
	Ms is round((T1 - T0) * 1000),
	flag(lps_plan_expanded, E, E),
	flag(lps_plan_generated, G, G),
	(   Outcome = found(Plan)
	->  include([S]>>(S \== []), Plan, Steps), length(Steps, L)
	;   L = none
	),
	st_trace(plan_stats(stats{expanded: E, generated: G, length: L, ms: Ms})).

		 /*******************************
		 *    choosing a search		*
		 *******************************/

/* The `auto` rule, and it is deliberately something you can hold in your head:

     try BFS with a node budget; if the budget runs out, hand over to greedy.

   No static measurement of the problem can tell these two cases apart —
   I tried. Branching factor does not: the goat branches four ways at the
   start and so does blocks world. The heuristic's own estimate at the initial
   state does not either, and for a very specific reason: the delete relaxation
   makes blocks world *look* four steps deep, because in a world where moving a
   block never un-clears anything you can build the tower directly. That is
   exactly the illusion that makes the heuristic a good guide and a bad
   estimator.

   So auto measures the only thing that is not guesswork — how far BFS
   actually gets. A couple of hundred expansions settles the goat (it needs
   fewer than a hundred) and is cheap enough to throw away on a problem where
   BFS was never going to finish. `nodes(N)` moves the line.
   Programs that want a guarantee ask for it: `search(bfs)` is unbudgeted and
   optimal, which is why examples/start/goat_declarative.pl pins it.
*/
search_with(Options, P, State0, Goals, Denials, Cfg, Plan) :-
	strategy(Options, S0),
	budget(Options, Budget),
	(   S0 == auto
	->  (   run_search(bfs, P, State0, Goals, Denials, Cfg, Budget, Plan)
	    ->	record_strategy(bfs, within_budget(Budget))
	    ;	run_search(greedy, P, State0, Goals, Denials, Cfg, infinite, Plan)
	    ->	record_strategy(greedy, after_budget(Budget))
	    ;	record_strategy(greedy, after_budget(Budget)), fail
	    )
	;   run_search(S0, P, State0, Goals, Denials, Cfg, infinite, Plan)
	->  record_strategy(S0, declared)
	;   record_strategy(S0, declared), fail
	).

strategy(Options, S) :- memberchk(search(S), Options), search_name(S), !.
strategy(_, auto).

search_name(bfs).
search_name(greedy).
search_name(astar).
search_name(auto).

%	Expansions, not states: the number of times a node is taken off the
%	frontier and its successors computed. Successor generation is where the
%	time goes, so it is the honest unit.
%
%	1000 since the review made an expansion cheap (about a millisecond on the
%	PDDL examples, against tens before): with 250, gripper-p1 missed its
%	eleven-step plan by two expansions and got fifteen steps from greedy.
budget(Options, B) :- memberchk(nodes(B), Options), integer(B), !.
budget(_, 1000).

run_search(bfs, P, State0, Goals, Denials, Cfg, Budget, Plan) :-
	visited_add(State0, t, Visited),
	bfs(q([node(State0, [])], []), Visited, P, Goals, Denials, Cfg, Budget, Plan).
run_search(greedy, P, State0, Goals, Denials, Cfg, Budget, Plan) :-
	( relaxed_h(P, Denials, State0, Goals, H0) -> true ; H0 = 0 ),
	visited_add(State0, 0, Best),
	list_to_heap([p(H0, 0)-anode(State0, 0, [])], Open),
	greedy(Open, 1, Best, P, Goals, Denials, Cfg, Budget, Plan).
run_search(astar, P, State0, Goals, Denials, Cfg, Budget, Plan) :-
	(   relaxed_hmax(P, Denials, State0, Goals, H0)
	->  visited_add(State0, 0, Best),
	    list_to_heap([p(H0, 0, 0)-anode(State0, 0, [])], Open),
	    astar(Open, 1, Best, P, Goals, Denials, Cfg, Budget, Plan)
	;   fail                         % the relaxation says: unreachable
	).

record_strategy(S, How) :- st_trace(plan_strategy(S, How)).

%!	plan_summary(+Trace, -Text) is semidet.
%
%	One line about the last search in Trace, for the command line and the
%	IDE's status line: "plan of 11 steps, by breadth-first search; 252
%	states expanded, 254 generated, 237 ms". Fails when no search ran.
plan_summary(Trace, Text) :-
	(   last_member(plan_stats(St), Trace) -> true ; fail ),
	(   last_member(plan_strategy(S, How), Trace) -> true ; S = unknown, How = declared ),
	search_words(S, How, Words),
	(   St.length == none
	->  format(atom(Text), 'no plan found by ~w; ~D states expanded, ~D generated, ~D ms',
		   [Words, St.expanded, St.generated, St.ms])
	;   format(atom(Text), 'plan of ~w steps, by ~w; ~D states expanded, ~D generated, ~D ms',
		   [St.length, Words, St.expanded, St.generated, St.ms])
	).

%	The short form, for a status line: "plan: 6 steps, breadth-first search,
%	84 states".
plan_summary_short(Trace, Text) :-
	(   last_member(plan_stats(St), Trace) -> true ; fail ),
	(   last_member(plan_strategy(S, _), Trace) -> true ; S = unknown ),
	short_search(S, W),
	(   St.length == none
	->  format(atom(Text), 'no plan (~w, ~D states)', [W, St.expanded])
	;   format(atom(Text), 'plan: ~w steps, ~w, ~D states', [St.length, W, St.expanded])
	).

short_search(bfs, 'breadth-first search') :- !.
short_search(greedy, 'greedy search') :- !.
short_search(astar, 'A* search') :- !.
short_search(S, S).

%	The trace is newest first in a session and oldest first after a run; the
%	two records are written together, so any consistent pick is right.
last_member(X, L) :- member(X, L), !.

search_words(bfs, within_budget(_), 'breadth-first search, within its budget') :- !.
search_words(greedy, after_budget(B), W) :- !,
	format(atom(W), 'greedy search, after breadth-first search used its budget of ~D states', [B]).
search_words(bfs, _, 'breadth-first search') :- !.
search_words(greedy, _, 'greedy search') :- !.
search_words(astar, _, 'A* search') :- !.
search_words(S, _, S).

spend(infinite, infinite) :- !.
spend(N, N1) :- N > 0, N1 is N - 1.

horizon(Options, H) :- memberchk(horizon(H), Options), !.
horizon(_, 12).

max_concurrency(Options, N) :- memberchk(max_concurrency(N), Options), !.
max_concurrency(_, 3).

save_store_state(state(S, N)) :- st_state_list(S), st_now(N).
restore_store_state(state(S, N)) :- st_set_state(S), st_set_now(N).

%	The queue is two lists, front and back: taking from the front and adding
%	at the back are constant time, and the back is reversed only when the
%	front runs out.
bfs(Q0, Visited, P, Goals, D, Cfg, B, Plan) :-
	queue_pop(Q0, node(State, Plan0), Q1),
	(   with_state(State, goals_hold(P, Goals))
	->  reverse(Plan0, Plan)
	;   Cfg = cfg(H, _), length(Plan0, L), L >= H
	->  bfs(Q1, Visited, P, Goals, D, Cfg, B, Plan)
	;   spend(B, B1),
	    count(lps_plan_expanded),
	    Cfg = cfg(_, MaxC),
	    successors(P, State, D, MaxC, Succs),
	    fresh(Succs, Visited, Plan0, New, Visited1),
	    queue_push_all(New, Q1, Q2),
	    bfs(Q2, Visited1, P, Goals, D, Cfg, B1, Plan)
	).

queue_pop(q([X|F], B), X, q(F, B)) :- !.
queue_pop(q([], B), X, Q) :- B \== [], reverse(B, F), queue_pop(q(F, []), X, Q).

queue_push_all([], Q, Q).
queue_push_all([X|Xs], q(F, B), Q) :- queue_push_all(Xs, q(F, [X|B]), Q).

%	The visited set: an AVL tree keyed by the state in standard order, so
%	that two states with the same fluents in a different order are the same
%	state. A lookup is a logarithmic number of comparisons, against the
%	linear scan with a sort per comparison that it replaces.
state_key(S, Key) :- msort(S, Key).

visited_add(S, V, Visited) :- state_key(S, K), list_to_assoc([K-V], Visited).

fresh([], Visited, _, [], Visited).
fresh([ActionSet-S|Ss], Visited, Plan0, New, Visited1) :-
	state_key(S, Key),
	(   get_assoc(Key, Visited, _)
	->  fresh(Ss, Visited, Plan0, New, Visited1)
	;   count(lps_plan_generated),
	    New = [node(S, [ActionSet|Plan0])|New1],
	    put_assoc(Key, Visited, t, V2),
	    fresh(Ss, V2, Plan0, New1, Visited1)
	).

		 /*******************************
		 *   greedy best-first (stage 2)*
		 *******************************/

/* Same successor relation, same denials, same everything — only the order in
   which nodes come off the frontier changes. Open is kept sorted by the
   heuristic, cheapest first; ties keep insertion order, which is
   breadth-first-ish and prefers shorter plans among equally promising states.
*/
%	The open list is a pairing heap keyed by p(H, Seq): the heuristic first,
%	then the order of insertion, so that ties are broken first come, first
%	served, as the sorted list did.
%
%	`Best` keeps the fewest cycles each state has been reached in, and a
%	state reached again in fewer is pushed again. Greedy search goes deep
%	first; with a plain visited set, a state first met near the horizon kept
%	that long path, and lights-p1 had no plan within ten cycles although its
%	plan has six.
greedy(Open0, Seq, Best, P, Goals, D, Cfg, B, Plan) :-
	get_from_heap(Open0, _, anode(State, G, Plan0), Open1),
	state_key(State, Key),
	(   get_assoc(Key, Best, G0), G0 < G
	->  greedy(Open1, Seq, Best, P, Goals, D, Cfg, B, Plan)        % stale
	;   with_state(State, goals_hold(P, Goals))
	->  reverse(Plan0, Plan)
	;   Cfg = cfg(H, _), G >= H
	->  greedy(Open1, Seq, Best, P, Goals, D, Cfg, B, Plan)
	;   spend(B, B1),
	    count(lps_plan_expanded),
	    Cfg = cfg(_, MaxC),
	    successors(P, State, D, MaxC, Succs),
	    G1 is G + 1,
	    %  A node the relaxation cannot solve at all is a dead end and is
	    %  dropped, not merely deprioritised. That is where most of the
	    %  pruning comes from on a problem with irreversible mistakes.
	    foldl(greedy_push(P, D, Goals, G1, Plan0), Succs, Open1-Seq-Best, Open2-Seq1-Best1),
	    greedy(Open2, Seq1, Best1, P, Goals, D, Cfg, B1, Plan)
	).

greedy_push(P, D, Goals, G1, Plan0, Set-S, O0-S0-B0, O1-S1-B1) :-
	state_key(S, K),
	(   get_assoc(K, B0, Gk), Gk =< G1
	->  O1 = O0, S1 = S0, B1 = B0
	;   relaxed_h(P, D, S, Goals, Hn)
	->  count(lps_plan_generated),
	    add_to_heap(O0, p(Hn, S0), anode(S, G1, [Set|Plan0]), O1),
	    S1 is S0 + 1,
	    put_assoc(K, B0, G1, B1)
	;   O1 = O0, S1 = S0, put_assoc(K, B0, G1, B1)                % dead end
	).

		 /*******************************
		 *	  A* on h_max		*
		 *******************************/

/* The search the review asked for: optimal like BFS, informed like greedy.
   f = g + h, where g is the number of cycles so far and h is h_max, the last
   relaxed layer at which a goal first appears. The relaxed graph applies
   every applicable action in every layer and never deletes, so a goal cannot
   appear later in it than in any real plan: h_max never overestimates the
   cycles left, and the first goal state taken off the heap is a shortest
   plan.

   `Best` maps each state to the smallest g it has been reached with. A state
   reached again more cheaply is pushed again (re-opened), and a stale entry
   is skipped when it comes off the heap; so optimality does not depend on
   h_max being consistent. Ties on f prefer the larger g (the deeper node),
   which is the usual way of reaching a goal sooner among equals.
*/
astar(Open0, Seq, Best, P, Goals, D, Cfg, B, Plan) :-
	get_from_heap(Open0, _, anode(State, G, Plan0), Open1),
	state_key(State, Key),
	(   get_assoc(Key, Best, G0), G0 < G
	->  astar(Open1, Seq, Best, P, Goals, D, Cfg, B, Plan)        % stale
	;   with_state(State, goals_hold(P, Goals))
	->  reverse(Plan0, Plan)
	;   Cfg = cfg(H, _), G >= H
	->  astar(Open1, Seq, Best, P, Goals, D, Cfg, B, Plan)
	;   spend(B, B1),
	    count(lps_plan_expanded),
	    Cfg = cfg(_, MaxC),
	    successors(P, State, D, MaxC, Succs),
	    G1 is G + 1,
	    foldl(astar_push(P, D, Goals, G1, Plan0), Succs, Open1-Seq-Best, Open2-Seq1-Best1),
	    astar(Open2, Seq1, Best1, P, Goals, D, Cfg, B1, Plan)
	).

astar_push(P, D, Goals, G1, Plan0, Set-S, O0-S0-B0, O1-S1-B1) :-
	state_key(S, K),
	(   get_assoc(K, B0, Gk), Gk =< G1
	->  O1 = O0, S1 = S0, B1 = B0
	;   relaxed_hmax(P, D, S, Goals, Hm)
	->  count(lps_plan_generated),
	    F is G1 + Hm, NegG is -G1,
	    add_to_heap(O0, p(F, NegG, S0), anode(S, G1, [Set|Plan0]), O1),
	    S1 is S0 + 1,
	    put_assoc(K, B0, G1, B1)
	;   O1 = O0, S1 = S0, B1 = B0                                  % dead end
	).

/* The heuristic: level sum (the sum of the layers at which the goal atoms first appear), not h^add, over the delete relaxation (§I.7.4 stage 2).

   Build the relaxed planning graph — apply every applicable action, keep only
   what it *adds*, never remove anything — until each goal has appeared or the
   layers stop growing. h is the sum over goals of the layer at which each first
   appeared. Ignoring deletions makes it cheap and makes it lie in a known
   direction (it never notices that achieving one goal undid another), which is
   why it guides a greedy search well and would ruin an optimal one.

   The failure case matters as much as the number: if the layers reach a
   fixpoint with a goal still missing, then *no* sequence of actions can reach
   it even when nothing is ever undone. The state is a genuine dead end, and
   relaxed_h/4 fails rather than returning a large number.
*/
relaxed_h(P, D, State, Goals, H) :-
	relaxed_costs(P, D, State, Goals, Costs),
	sum_list(Costs, H).

%	h_max: the layer at which the last goal first appears. Admissible for
%	the number of cycles — see astar/9.
relaxed_hmax(P, D, State, Goals, H) :-
	relaxed_costs(P, D, State, Goals, Costs),
	( Costs == [] -> H = 0 ; max_list(Costs, H) ).

/* Which goals the relaxation can speak about. A positive fluent of the
   state can only be added in the relaxation, so if it is still missing when
   the layers stop growing, no real plan reaches it: a dead end. A negated
   goal (`not on(strip-light)`) or an intensional one (`goal_reached`, the
   fluent a disjunctive PDDL goal becomes) is different: a layer that never
   deletes can make a negated goal look unreachable when a single action
   would reach it. Before the review such a goal made every state look like
   a dead end, so greedy search could not solve lights-p1 at all. Those goals
   now cost nothing in the estimate and never prune.
*/
relaxed_costs(P, D, State, Goals, Costs) :-
	goal_list(Goals, Gs0),
	partition(relaxable_goal(P), Gs0, Gs, _Others),
	(   Gs == []
	->  Costs = []
	;   empty_assoc(Applied0),
	    relaxed_layers(P, D, Applied0, State, Gs, 0, [], Costs),
	    length(Gs, NG), length(Costs, NC), NC =:= NG
	).

relaxable_goal(P, G) :-
	nonvar(G), G \= not(_), G \= (\+ _),
	\+ p_intensional(P, G).

goal_list(Goals, Gs) :- is_list(Goals), !, Gs = Goals.
goal_list((A, B), Gs) :- !, goal_list(A, GA), goal_list(B, GB), append(GA, GB, Gs).
goal_list(G, [G]).

%	Costs0 accumulates Goal-Layer for goals already reached; the recursion
%	stops when every goal has one, or when a layer adds nothing.
relaxed_layers(P, D, Applied, Layer, Gs, N, Costs0, Costs) :-
	reached_now(P, Layer, Gs, N, Costs0, Costs1),
	length(Costs1, Reached), length(Gs, NG),
	(   Reached =:= NG
	->  pairs_costs(Costs1, Costs)
	;   N >= 40                      % a guard, not a policy: 40 layers is a
	->  fail                         % relaxation that is going nowhere
	;   relaxed_expand(P, D, Applied, Layer, Next, Applied1),
	    \+ same_state(Layer, Next),
	    N1 is N + 1,
	    relaxed_layers(P, D, Applied1, Next, Gs, N1, Costs1, Costs)
	).

pairs_costs(Pairs, Costs) :- findall(C, member(_-C, Pairs), Costs).

reached_now(_, _, [], _, Costs, Costs) :- !.
reached_now(P, Layer, [G|Gs], N, Costs0, Costs) :-
	(   member(G0-_, Costs0), G0 == G
	->  Costs1 = Costs0
	;   with_state(Layer, goals_hold(P, [G]))
	->  Costs1 = [G-N|Costs0]
	;   Costs1 = Costs0
	),
	reached_now(P, Layer, Gs, N, Costs1, Costs).

%	One relaxed layer: everything every applicable action adds, unioned onto
%	what is already there. Terminations and the removal half of `updates` are
%	dropped — that is the relaxation.
relaxed_expand(P, D, Applied0, Layer, Next, Applied) :-
	with_state(Layer, relaxed_additions(P, D, Applied0, Adds, Applied)),
	foldl(add_fluent, Adds, Layer, Next).

/* The relaxation keeps an action's *positive* preconditions and drops its
   negative ones, as the delete relaxation does. Before the review it
   dropped both: candidate_action/2 binds an action from some of its
   requirements but does not check the rest, so the relaxed problem had lost
   most preconditions as well as every delete, and the heuristic guided
   little. A positive precondition is an applicability denial whose fluent
   conditions are all negated (`false pick_up(X) …, not clear(X) at T1`):
   in a layer that only grows, such a denial that holds now held in every
   earlier layer too, so applying it can never block an action that some
   real state allows. */
%
%	Applied holds the actions already applicable in an earlier layer. A
%	layer only grows, so their positive preconditions still hold, and only
%	the new candidates are checked; on logistics-p1 those checks were three
%	quarters of the planner's time. Every applicable action's effects are
%	still collected, because a conditional effect can start to hold later.
relaxed_additions(P, D, Applied0, Adds, Applied) :-
	findall(A, ( candidate_action(P, A), ground(A) ), As0),
	sort(As0, As1),
	partition(applied_before(Applied0), As1, Before, Fresh0),
	exclude(relaxed_blocked_(D), Fresh0, Fresh),
	foldl(mark_applied, Fresh, Applied0, Applied),
	append(Before, Fresh, As),
	st_now(T), T2 is T + 1,
	findall(Fl,
		( member(A, As),
		  (   p_initiated(P, happens(A, T, T2), Fl, Cond), holds_all(Cond)
		  ;   p_updated(P, happens(A, T, T2), TFl, Old-New, Cond),
		      st_state(TFl), holds_all(Cond),
		      replace_term(TFl, Old, New, Fl)
		  ) ),
		Adds0),
	sort(Adds0, Adds).

goals_hold(_P, []) :- !.
goals_hold(P, [G|Gs]) :- !, goals_hold(P, G), goals_hold(P, Gs).
goals_hold(_P, G) :- st_now(T), dc_query(holds(G, T)).

%	Evaluate a query against a hypothetical state. This is §I.6's fork in
%	miniature: the state is a value, so trying one out costs a rebind.
with_state(State, Goal) :-
	st_state_list(Old),
	setup_call_cleanup(st_set_state(State), once(Goal), st_set_state(Old)).

		 /*******************************
		 *	   successors		*
		 *******************************/

%!	successors(+Program, +State, +Denials, +MaxConcurrency, -Pairs) is det.
%
%	Pairs are ActionSet-NextState. An action set must be individually
%	applicable, jointly free of interference, and must not produce a state
%	that a prospective denial rejects.
successors(P, State, Denials, MaxC, Pairs) :-
	with_state(State, applicable_actions(P, Denials, Applicable)),
	findall(Set, action_subset(Applicable, MaxC, Set), Sets0),
	include([S]>>(S \== []), Sets0, Sets),
	findall(Set-Next,
		( member(Set, Sets),
		  \+ interferes(Set, Denials),
		  apply_actions(P, State, Set, Next),
		  \+ prospectively_rejected(P, Set, Next, Denials) ),
		Pairs).

%	Subsets of at most MaxC elements, largest first: a step that does more
%	is preferred, which keeps plans short without needing a heuristic.
action_subset(Actions, MaxC, Set) :-
	length(Actions, N),
	Max is min(MaxC, N),
	between(0, Max, K0), K is Max - K0,
	length(Set, K),
	subset_of(Set, Actions).

subset_of([], _).
subset_of([X|Xs], [Y|Ys]) :-
	( X = Y, subset_of(Xs, Ys) ; subset_of([X|Xs], Ys) ).

/* Row 2 of §I.7.4: *generate* only applicable actions rather than enumerate
   every ground instance and reject.

   Candidates come from the action theory itself — the causal laws — not from
   a cross product over the declared actions. Solving a law's own requirements
   against the current state binds most of the action's arguments for free:

     transport(O,L1,L2) updates L1 to L2 in loc(O,L1)

   `loc(O,L1)` must hold, which binds O and L1 to something actually in the
   state; only L2 is left, and it ranges over the values seen in *that
   argument position of that fluent* anywhere in the program. That typed
   universe is what stops `transport(goat, south, cabbage)` from being
   considered at all.

   The alternative — a universe of every constant in the program — is what
   makes naive grounding explode, and it is not merely slower: it generates
   nonsense actions whose successor states then have to be deduplicated.
*/
%	The candidates are made unique *before* the two expensive tests. The
%	generator finds the same action once for every way its requirements can
%	be met (gripper's pick finds each ball once per gripper and per room), and
%	before the review every one of those copies was applied and checked
%	against the denials: thousands of checks an expansion for 36 actions.
applicable_actions(P, Denials, Applicable) :-
	findall(A, ( candidate_action(P, A), ground(A) ), As0),
	sort(As0, As),
	include(applicable_now(P, Denials), As, Applicable).

%	Not a yall lambda: a lambda is copied before it is called, and the copy
%	would take the whole program term with it, renaming its variables.
applicable_now(P, Denials, A) :-
	changes_state(P, A),
	\+ blocked_now(A, Denials).

candidate_action(P, A) :-
	p_updated(P, happens(A, _, _), TFl, Old-New, Cond),
	st_state(TFl),
	holds_all(Cond),
	bind_replacements(P, TFl, Old, New).
candidate_action(P, A) :-
	( p_initiated(P, happens(A, _, _), Fl, Cond)
	; p_terminated(P, happens(A, _, _), Fl, Cond)
	),
	holds_all(Cond),
	nonvar(Fl),
	bind_remaining(P, A).

%	`Old-New` may be a single subterm or a list of them; each New ranges
%	over the values seen where the matching Old sits in the fluent.
/* A law whose new value is *computed* — `chop(tree) updates N to M in
   has(log, N) if M is N + 1` — has already bound New by the time the
   conditions have been solved, and there is nothing to enumerate. Consulting
   the position universe anyway asks whether the computed value happens to
   appear somewhere in the program text, which for arithmetic it usually does
   not: the planner then generated no candidate actions at all and reported
   that a perfectly ordinary crafting problem had no plan.
*/
bind_replacements(_, _, _, New) :-
	ground(New), !.
bind_replacements(P, TFl, Old, New) :-
	is_list(Old), !,
	bind_replacement_list(P, TFl, Old, New).
bind_replacements(P, TFl, Old, New) :-
	position_universe(P, TFl, Old, Values),
	member(New, Values).

bind_replacement_list(_, _, [], []).
bind_replacement_list(P, TFl, [O|Os], [N|Ns]) :-
	(   ground(N)
	->  true
	;   position_universe(P, TFl, O, Values),
	    member(N, Values)
	),
	bind_replacement_list(P, TFl, Os, Ns).

%	Every atomic value seen at the position `Old` occupies in this fluent,
%	anywhere in the program: the state, the initial state, the denials, the
%	causal laws and the `achieve` goal. The goal matters — `north` appears
%	nowhere in the goat's initial state.
position_universe(P, Fluent, Old, Values) :-
	functor(Fluent, F, N),
	argument_position(Fluent, Old, Pos),
	findall(V,
		( program_fluent_instance(P, Inst),
		  functor(Inst, F, N),
		  arg(Pos, Inst, V),
		  atomic(V) ),
		Vs),
	sort(Vs, Values).

argument_position(Fluent, Old, Pos) :-
	compound(Fluent),
	functor(Fluent, _, N),
	between(1, N, Pos),
	arg(Pos, Fluent, A),
	A == Old, !.

%	Anywhere a fluent term appears in the program, so the universe includes
%	values the initial state never mentions.
program_fluent_instance(_P, F) :- st_state(F).
program_fluent_instance(P, F) :- p_initial_state(P, L), member(F, L).
program_fluent_instance(P, F) :- plan_goals(P, L), member(F, L).
program_fluent_instance(P, F) :- p_d_pre(P, Conds), member(holds(F0, _), Conds), unneg(F0, F).
program_fluent_instance(P, F) :- p_initiated(P, _, F, _).
program_fluent_instance(P, F) :- p_terminated(P, _, F, _).

unneg(not(F), F) :- !.
unneg(F, F).

/* Whatever the causal law left unbound has to come from somewhere else, and
   the *preconditions* are where. `pick-up(?x)` in blocks world binds nothing
   through its effect — `holding(?x)` is created, not matched — so an engine
   that generates only from effects generates nothing at all, which is what
   happened the first time a PDDL domain came through this planner.

   Its applicability denials say what must hold for it to run:

       false pick_up(X) from T1 to _, not clear(X) at T1.
       false pick_up(X) from T1 to _, not ontable(X) at T1.

   so `clear(X)` and `ontable(X)` are requirements, and solving them against
   the current state binds X to blocks that are actually clear and on the
   table. This is the standard "generate from preconditions" move, and it is
   what makes the planner usable on domains written by someone else.
*/
bind_remaining(P, A) :-
	term_variables(A, Vs),
	(   Vs == [] -> true
	;   ordered_requirements(P, A, Rs)
	->  satisfy_in_order(Rs, P, A),
	    (   ground(A) -> true
	    ;   \+ \+ bind_from_effects(P, A) -> bind_from_effects(P, A)
	    ;   term_variables(A, Rest), bind_from_universe(P, A, Rest)
	    )
	%  The test is on a *copy*, because `->` commits to its condition's
	%  first solution — asking "can requirements bind this?" by trying to
	%  bind it yields exactly one candidate action instead of all of them.
	;   can_bind_from_requirements(P, A)
	->  (   \+ \+ bind_from_requirements(P, A)
	    ->  bind_from_requirements(P, A)
	    %  The requirements bind a part of the action and no more.
	    ;   bind_some_requirements(P, A),
		bind_from_effects(P, A)
	    )
	;   bind_from_universe(P, A, Vs)
	).

%	The last resort: every constant seen as an argument of this action in a
%	denial.
bind_from_universe(P, A, Vs) :-
	functor(A, F, N),
	findall(V, ( p_d_pre(P, Conds), member(happens(A2, _, _), Conds),
		     functor(A2, F, N), arg(_, A2, V), atomic(V) ), Vs0),
	sort(Vs0, Universe),
	Universe \== [],
	bind_all(Vs, Universe).

/* The fast path, from the review: one pass over the action's applicability
   requirements in a fixed order. Each requirement that still shares an
   unbound variable with the action is satisfied against the state (or the
   timeless facts), and the next one sees its bindings. The older path below
   chose *which* requirement to satisfy next nondeterministically, so every
   binding was found once per order of the requirements: for gripper's
   pick, with three requirements, six times, and 345,000 redos to plan four
   balls.

   Only a denial with a single condition besides the action gives a strict
   requirement. `false go(A,B) …, not door(A,B), not door(B,A)` is PDDL's
   `or`: one door is enough, and requiring both found no plan for lights-p1.
   `false x(A) …, not p(A), q(A)` asks for p only when q holds. Such denials
   are left to blocked_now/2. A strict requirement that cannot be met is not
   a loss: it blocks the action in every completion. A requirement on an intensional fluent is
   not used for binding (it is not in the state), only checked later by
   blocked_now/2, as before. Used only inside a search, where the denial
   index is set; elsewhere the older path runs unchanged.
*/
ordered_requirements(_P, A, Rs) :-
	nb_current('$lps_plan_denials', dn(App, _, _, _, _)),
	indexed(App, A, Ds),
	Ds \== [],
	foldl(denial_reqs(A), Ds, Rs0, []),
	Rs = Rs0.

denial_reqs(A, denial(T0, C0), Rs, Tail) :-
	copy_term(T0-C0, T-C),
	(   \+ T \= A,
	    C = [happens(A2, T1, _), Only], \+ A2 \= A
	->  T = A, A2 = A,
	    findall_shared_reqs([Only], T1, Rs, Tail)
	;   Rs = Tail
	).

%	The requirements of one denial, keeping the variables they share with
%	the action (no findall/3, which would copy them apart).
findall_shared_reqs([], _, Tail, Tail).
findall_shared_reqs([C|Cs], T1, Rs, Tail) :-
	(   C = holds(not(F), T), nonvar(F), T == T1
	->  Rs = [state(F)|Rs1]
	;   C = holds(not(F), T), nonvar(F), var(T)
	->  Rs = [state(F)|Rs1]
	;   requirement_of(C, R), R = goal(_)
	->  Rs = [R|Rs1]
	;   Rs = Rs1
	),
	findall_shared_reqs(Cs, T1, Rs1, Tail).

%	Every requirement is satisfied, not only those that still bind
%	something: in logistics, `at(?a, ?from)` binds the aircraft to whatever
%	is at a place, a package included, and only `(airplane ?a)` after it
%	says that a package does not fly. Skipping it produced 150 inapplicable
%	candidates in the first state, each then refused by blocked_now/2.
satisfy_in_order([], _, _).
satisfy_in_order([R|Rs], P, A) :-
	(   R = state(F), ( F = [_|_] ; p_intensional(P, F) )
	->  true
	;   ground(R)
	->  once(satisfy_requirement(P, R))
	;   satisfy_requirement(P, R)
	),
	satisfy_in_order(Rs, P, A).

/* The requirements can leave a variable unbound. The goat puzzle written
   with one law that initiates and one law that terminates

       initiated(happens(row(From, To), _, _), loc(farmer, To), []).
       terminated(happens(row(From, To), _, _), loc(farmer, From), []).
       false row(From, _) from T1 to _, not loc(farmer, From) at T1.

   is the case: the denial says where the farmer must be, and nothing says
   where the farmer can go. (Logical English writes the puzzle this way; the
   older syntax writes one `updates` law, and candidate_action/2 has a clause
   for that.) The effects of the action then give the rest: a fluent that the
   action terminates is a fluent of the current state, and an argument of a
   fluent that the action initiates is one of the values seen at that
   position anywhere in the program.
*/
bind_some_requirements(P, A) :-
	(   requirement_step(P, A)
	*-> bind_some_requirements(P, A)
	;   true
	).

requirement_step(P, A) :-
	term_variables(A, Vs0), length(Vs0, N0), N0 > 0,
	denial_requirement(P, A, R),
	satisfy_requirement(P, R),
	term_variables(A, Vs1), length(Vs1, N1),
	N1 < N0.

bind_from_effects(P, A) :-
	term_variables(A, Vs),
	(   Vs == []
	->  true
	;   Vs = [V|_],
	    effect_binding(P, A, V),
	    bind_from_effects(P, A)
	).

effect_binding(P, A, V) :-
	(   terminated_with(P, A, V, _)
	->  terminated_with(P, A, V, Fl),
	    st_state(Fl)
	;   initiated_with(P, A, V, _)
	->  initiated_with(P, A, V, Fl),
	    position_universe(P, Fl, V, Values),
	    member(V, Values)
	),
	nonvar(V).

terminated_with(P, A, V, Fl) :-
	p_terminated(P, happens(A, _, _), Fl, _), nonvar(Fl),
	term_variables(Fl, FVs), memberchk_eq(V, FVs).
initiated_with(P, A, V, Fl) :-
	p_initiated(P, happens(A, _, _), Fl, _), nonvar(Fl),
	argument_position(Fl, V, _).

can_bind_from_requirements(P, A) :-
	copy_term(A, A1),
	denial_requirement(P, A1, R),
	satisfy_requirement(P, R), !.

bind_from_requirements(P, A) :-
	term_variables(A, Vs0), length(Vs0, N0), N0 > 0,
	denial_requirement(P, A, R),
	satisfy_requirement(P, R),
	term_variables(A, Vs1), length(Vs1, N1),
	N1 < N0,                                  % this step bound something
	( N1 =:= 0 -> true ; bind_from_requirements(P, A) ).

/* One positive requirement of an applicability denial, with its variables
   shared with this action. The copy is deliberate: the denial's own variables
   must not be bound for later candidates.

   Two shapes, because a requirement can be about the state or about the
   program: `holds(not(F), T)` says the fluent F must hold, and a bare `not(G)`
   says the timeless goal G must succeed — which is how a PDDL type test
   (`(room ?from)`) arrives.
*/
denial_requirement(P, A, Req) :-
	requirement_conds(P, A, Conds0),
	copy_term(Conds0, Conds),
	member(happens(A2, _, _), Conds),
	\+ A2 \= A,
	A2 = A,
	member(C, Conds),
	requirement_of(C, Req).

%	Inside a search the index of plan_for/4 answers; outside one (a caller
%	that never set it), every denial is a candidate, as before.
requirement_conds(_P, A, Conds) :-
	nb_current('$lps_plan_denials', dn(_, _, _, _, Reqs)), !,
	indexed(Reqs, A, Cs),
	member(Conds, Cs).
requirement_conds(P, _, Conds) :-
	p_d_pre(P, Conds).

requirement_of(holds(not(F), _), state(F)) :- nonvar(F).
requirement_of(not(G), goal(G)) :- nonvar(G), G \= holds(_, _), G \= happens(_, _, _).

satisfy_requirement(_, state(F)) :- st_state(F).
%	A timeless requirement is answered by the program's own timeless clauses
%	first — they are indexed, not asserted, so a module call does not see
%	them — and by the module only as a fallback for genuine externals.
satisfy_requirement(P, goal(G)) :-
	(   p_l_timeless(P, G, Body), holds_all(Body)
	;   catch_or_fail(p_call(P, G))
	).

bind_all([], _).
bind_all([V|Vs], Consts) :- member(V, Consts), bind_all(Vs, Consts).

%	An action with no effect on the state cannot contribute to reaching a
%	goal, so it is dropped before subsets are formed. This is the pruning
%	that keeps subset branching tractable; it can only remove no-ops.
changes_state(P, A) :-
	st_state_list(S),
	apply_actions(P, S, [A], Next),
	\+ same_state(S, Next).

same_state(A, B) :- msort(A, X), msort(B, Y), X == Y.

/* Conditions are evaluated as a *conjunction*, with bindings shared across
   literals. That is not a detail: in

     false loc(goat,L) at T, loc(wolf,L) at T, not loc(farmer,L) at T, row(_,_) to T.

   the whole constraint is that the three fluents talk about the *same* L.
   Checking each literal independently — which is what forall/2 does — makes
   the denial vacuous, because `not loc(farmer,L)` succeeds for an unbound L
   whenever the farmer is anywhere at all. The engine's holds_all/1 is the
   same conjunctive evaluation the cycle uses, so planner and cycle agree.
*/
conditions_hold(Conds) :-
	exclude([happens(_, _, _)]>>true, Conds, Rest),
	st_now(T),
	bind_condition_times(Rest, T),
	holds_all(Rest).

bind_condition_times([], _).
bind_condition_times([holds(_, T)|Cs], Now) :- !,
	( var(T) -> T = Now ; true ),
	bind_condition_times(Cs, Now).
bind_condition_times([_|Cs], Now) :- bind_condition_times(Cs, Now).

%!	blocked_now(+Action, +Denials) is semidet.
%
%	Row 2: an applicability denial forbids this action in this state.
blocked_now(A, dn(App, _, _, _, _)) :-
	indexed(App, A, Ds),
	blocked_by(A, Ds).

relaxed_blocked_(D, A) :- relaxed_blocked(A, D).

applied_before(Applied, A) :- get_assoc(A, Applied, _).
mark_applied(A, Ap0, Ap) :- put_assoc(A, Ap0, t, Ap).

%	Only the positive preconditions: the relaxation (relaxed_additions/3).
relaxed_blocked(A, dn(_, Pos, _, _, _)) :-
	indexed(Pos, A, Ds),
	blocked_by(A, Ds).

blocked_by(A, Ds) :-
	member(denial(Template, Conds), Ds),
	\+ Template \= A,
	copy_term(Template-Conds, T1-C1),
	T1 = A,
	bind_action_literal(C1, A),
	conditions_hold(C1), !.

bind_action_literal(Conds, A) :-
	member(happens(A1, _, _), Conds),
	\+ A1 \= A,
	A1 = A, !.
bind_action_literal(_, _).

%	Row 1: an action-only denial forbids a *set*, not an action.
interferes(Set, dn(_, _, Interf, _, _)) :-
	member(Conds, Interf),
	copy_term(Conds, C),
	%  Not findall/3: findall copies, and the copies would not share their
	%  variables with the other conditions. `O1 \= O2` in
	%  `false transport(O1,L1,L2), transport(O2,L1,L2), O1 \= O2` would then
	%  be asked of two unbound variables, and the denial would refuse nothing.
	happens_actions(C, Actions0),
	Actions0 \== [],
	split_negated(Actions0, Positive, Negative),
	subsumes_set(Positive, Set),
	%  A negated action literal in a denial says the action must *not* occur
	%  in the same set. `false transport(_,L1,L2) from T1 to T2, not row(L1,L2)
	%  from T1 to T2` is how the declarative goat says a crossing needs a
	%  rowing to go with it — the constraint is on the set, not on either
	%  action alone, which is why it lands here rather than in applicability.
	forall(member(N, Negative), \+ ( member(A, Set), \+ N \= A )),
	conditions_hold(C).

happens_actions([], []).
happens_actions([happens(A, _, _)|Cs], [A|As]) :- !, happens_actions(Cs, As).
happens_actions([_|Cs], As) :- happens_actions(Cs, As).

split_negated([], [], []).
split_negated([not(A)|As], P, [A|N]) :- !, split_negated(As, P, N).
split_negated([A|As], [A|P], N) :- split_negated(As, P, N).

subsumes_set([], _).
subsumes_set([A|As], Set) :- member(A, Set), subsumes_set(As, Set).

%	Row 3: prospective denials talk about the state the set would produce,
%	so they are checked against the successor rather than the current state.
prospectively_rejected(_P, Set, Next, dn(_, _, _, Prosp, _)) :-
	member(Conds, Prosp),
	copy_term(Conds, C),
	action_literals_match(C, Set),
	with_state(Next, conditions_hold(C)), !.

action_literals_match(Conds, Set) :-
	findall(A, member(happens(A, _, _), Conds), Actions0),
	split_negated(Actions0, Positive, Negative),
	(   Positive == []
	->  true
	;   subsumes_set(Positive, Set)
	),
	forall(member(N, Negative), \+ ( member(A, Set), \+ N \= A )).

		 /*******************************
		 *	  action theory		*
		 *******************************/

%!	apply_actions(+Program, +State, +Set, -Next) is det.
%
%	The successor state, using exactly the causal laws the cycle uses. The
%	state is an ordered list, and the order is preserved for the same reason
%	the cycle preserves it (lps_store.pl's header): solution order is
%	observable.
apply_actions(P, State, Set, Next) :-
	with_state(State, effects_of(P, Set, Terminated, Initiated, Updated)),
	foldl(remove_fluent, Terminated, State, S1),
	foldl([TFl-_, In, Out]>>remove_fluent(TFl, In, Out), Updated, S1, S2),
	foldl(add_fluent, Initiated, S2, S3),
	foldl([_-IFl, In, Out]>>add_fluent(IFl, In, Out), Updated, S3, Next).

effects_of(P, Set, Terminated, Initiated, Updated) :-
	st_now(T), T2 is T + 1,
	findall(Fl, ( member(A, Set), p_terminated(P, happens(A, T, T2), Fl, Cond),
		      holds_all(Cond) ), Terminated),
	findall(Fl, ( member(A, Set), p_initiated(P, happens(A, T, T2), Fl, Cond),
		      holds_all(Cond) ), Initiated),
	findall(TFl-IFl, ( member(A, Set), p_updated(P, happens(A, T, T2), TFl, Old-New, Cond),
			   replace_term(TFl, Old, New, IFl), lps_query:st_state_d(TFl),
			   holds_all(Cond) ), Updated).

remove_fluent(F, In, Out) :- exclude_unif(F, In, Out).
add_fluent(F, In, Out) :- ( memberchk_eq(F, In) -> Out = In ; append(In, [F], Out) ).

memberchk_eq(X, [Y|_]) :- X == Y, !.
memberchk_eq(X, [_|T]) :- memberchk_eq(X, T).

exclude_unif(_, [], []).
exclude_unif(Pat, [X|Xs], Ys) :-
	( \+ Pat \= X -> Ys = Ys1 ; Ys = [X|Ys1] ),
	exclude_unif(Pat, Xs, Ys1).

		 /*******************************
		 *    handing the plan over	*
		 *******************************/

%!	plan_to_session_goals(+Plan, +StartTime, +Options, -Goals) is det.
%
%	§I.7.5: the plan is handed to the *ordinary* cycle as goals with pinned
%	times, one action set per cycle. Nothing else changes — preconditions,
%	integrity constraints and the trace all work exactly as they do for a
%	hand-written program, which is why a planned program's `.lpst` is an
%	ordinary `.lpst`.
plan_to_session_goals(Plan, StartTime, _Options, Goals) :-
	findall(goal(Id, non_discardable, _, [], [], [Discard], (Conj, Discard = yes)),
		( nth0(I, Plan, Set), Set \== [],
		  T is StartTime + I, T2 is T + 1,
		  step_conjunction(Set, T, T2, Conj),
		  record_plan_step(T, I, Set),
		  Id is 1000000 + I ),
		Goals).

/* A planned action has no reactive rule behind it and no composite-event
   ancestry, so §I.10.5's chain — action → goal path → rule instance — bottoms
   out immediately and the explanation says nothing. The plan *is* the
   provenance here, so it is recorded: which step of which `achieve` scheduled
   this action, for which cycle. "Why did A not happen at T?" then has a real
   answer under planning mode too — usually "because the plan schedules it for
   a different cycle".
*/
record_plan_step(Cycle, Index, Set) :-
	st_program(P),
	( plan_goals(P, Achieve) -> true ; Achieve = [] ),
	copy_term(Set-Achieve, S-A), numbervars(S-A, 0, _),
	st_trace(plan_step(Cycle, Index, S, A)).

step_conjunction(Set, T1, T2, Conj) :-
	findall(happens(A, T1, T2), member(A, Set), Literals),
	Conj = Literals.
