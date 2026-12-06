/* lps_ids.pl — ids that belong to the process that minted them.
 *
 * Every handle this server hands out — a compiled program, a run session, an
 * assistant job, a live session — names a term held in *this* process's memory,
 * and every one of them is minted from a counter starting at zero. Two
 * processes of the same image therefore mint the same names: both call their
 * first session `s1`.
 *
 * That was only ever a bug in the plural, and it arrived by default. A
 * `fly deploy` gives an app two machines unless told otherwise; the proxy sent
 * a `run` to one and the `scene` that followed to the other, and `s1` there was
 * either absent — `lps_no_such_session(s1)`, which is what the user saw — or,
 * quite as likely and far worse, somebody else's session, answered from
 * silently. For a while the deployment was pinned to one machine, because the
 * server is one stateful process by design. Since December 2026 the tag on a
 * fly.io machine is the machine's own id, and a request that names another
 * machine's handle is sent there (replay_machine/3, at the end of this file;
 * docs/dev/deploy.md, "More than one machine").
 *
 * This is the belt to that's braces: a per-process tag on every id, so that a
 * handle which finds its way to the wrong process cannot be mistaken for a
 * local one. The failure that survives is the honest one — "no such session" —
 * and never the quiet wrong answer.
 *
 * The tag is not a secret and does not try to be one: it is unguessable enough
 * that ids do not collide, not enough to authorise anything. Authorisation is
 * `LPS_TOKEN`'s job.
 */

:- module(lps_ids, [
	tagged_id/2,           % +Base, -Id
	server_nonce/1,        % -Atom
	machine_id/1,          % -Atom                         semidet
	id_machine/2,          % +Id, -Machine                 semidet
	replay_machine/3       % +Request, +Dict, -Machine     semidet
	]).

:- use_module(library(random)).

:- dynamic nonce_cache/1.

%!	server_nonce(-Nonce) is det.
%
%	Six hex digits, fixed for the lifetime of this process. The pid is
%	mixed in because two processes started in the same instant on the same
%	host are exactly the case a bare random seed is worst at.
server_nonce(Nonce) :-
	nonce_cache(Nonce), !.
server_nonce(Nonce) :-
	machine_id(M), !,
	atom_concat(m, M, Nonce).
server_nonce(Nonce) :-
	with_mutex(lps_ids, ensure_nonce(Nonce)).

ensure_nonce(Nonce) :-
	nonce_cache(Nonce), !.
ensure_nonce(Nonce) :-
	current_prolog_flag(pid, Pid),
	random_between(0, 0xffffff, R),
	N is (Pid * 7919 + R) /\ 0xffffff,
	format(atom(Nonce), '~|~`0t~16r~6|', [N]),
	assertz(nonce_cache(Nonce)).

%!	tagged_id(+Base, -Id) is det.
%
%	`s3` becomes `s3-1b6257`. Clients treat these as opaque — nothing in
%	the IDE or the API parses an id — so the shape is free to say what it
%	needs to.
%	The counter each caller bumps to make `Base` is its own, and each
%	guards it with its own mutex: `retract(c(N)), assertz(c(N1))` run by
%	two HTTP workers at once loses one of them — the second retract finds
%	no clause and the whole registration fails — which is a rarer bug than
%	the one above but the same kind, and it costs nothing to close both at
%	once.
tagged_id(Base, Id) :-
	server_nonce(Nonce),
	atomic_list_concat([Base, -, Nonce], Id).


/*  Several machines (docs/dev/deploy.md, "More than one machine").

    On a fly.io machine the tag is not random: it is `m` and the machine's
    id (`FLY_MACHINE_ID`, set by fly.io; `LPS_MACHINE_ID` overrides it, for
    tests that run two servers on one computer). `s3-m148e21ea7d4e89` is
    then a session of machine 148e21ea7d4e89, and a request that names it
    can be sent there: the reply carries the header
    `fly-replay: prefer_instance=148e21ea7d4e89`, and fly.io's proxy sends
    the same request again to that machine. The browser sees only the
    answer of the right machine. A random tag (six hexadecimal digits, no
    `m`: a developer's server) names no machine. The same design as LE2's
    le_machine.pl. */

%!	machine_id(-Id) is semidet.
%	The id of this machine; fails off fly.io.
machine_id(Id) :-
	(   getenv('LPS_MACHINE_ID', Id0) -> true
	;   getenv('FLY_MACHINE_ID', Id0)
	),
	Id0 \== '',
	atom_string(Id, Id0).

%!	id_machine(+Id, -Machine) is semidet.
%	The machine whose tag ends Id.
id_machine(Id, Machine) :-
	( atom(Id) ; string(Id) ),
	string_length(Id, L), L < 80,
	split_string(Id, "-", "", Parts),
	Parts = [_, _|_],
	last(Parts, Tag),
	string_concat("m", M, Tag),
	string_length(M, ML), ML >= 6,
	string_codes(M, Cs),
	forall(member(C, Cs), code_type(C, alnum)),
	atom_string(Machine, M),
	!.

%!	replay_machine(+Request, +Dict, -Machine) is semidet.
%
%	The other machine that holds a handle this request names, anywhere in
%	its JSON (an operation of /lpsapi, or the arguments of a tool of
%	/mcp). Fails off fly.io, with LPS_MACHINE_REPLAY=off, for a request
%	that the proxy has already sent again (`fly-replay-src`: the machine is
%	gone, and the server answers "no such session" as before), and for a
%	body over 1 MB, which fly.io does not send again.
replay_machine(Request, Dict, Machine) :-
	\+ getenv('LPS_MACHINE_REPLAY', off),
	machine_id(Me),
	\+ memberchk(fly_replay_src(_), Request),
	(   memberchk(content_length(Length), Request)
	->  Length =< 1000000
	;   true
	),
	json_atom(Dict, Id),
	id_machine(Id, Machine),
	Machine \== Me,
	!.

json_atom(D, V) :-
	is_dict(D), !,
	get_dict(_, D, X),
	json_atom(X, V).
json_atom(L, V) :-
	is_list(L), !,
	member(X, L),
	json_atom(X, V).
json_atom(V, V) :-
	( string(V) ; atom(V) ).
