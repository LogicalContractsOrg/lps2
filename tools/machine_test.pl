% Several machines (docs/dev/deploy.md, "More than one machine"): an id
% names the machine that made it, and a request naming another machine's id
% is sent there (src/edges/lps_ids.pl).
:- use_module(library(plunit)).
:- use_module('../src/edges/lps_ids').

:- begin_tests(lps_machine).

off :- unsetenv('LPS_MACHINE_ID'), unsetenv('LPS_MACHINE_REPLAY').

test(random_tag_names_no_machine, [fail]) :-
    id_machine('s3-1b6257', _).

test(machine_tag) :-
    id_machine("s3-m148e21ea7d4e89", '148e21ea7d4e89'),
    id_machine('lps_prog_7-m148e21ea7d4e89', '148e21ea7d4e89').

test(other_machine_replays, [setup(setenv('LPS_MACHINE_ID', bbbbbbbb)), cleanup(off)]) :-
    replay_machine([], _{operation: "observe", session: "s1-maaaaaaaa"}, aaaaaaaa),
    % a tool's arguments of /mcp
    replay_machine([], _{params: _{arguments: _{world: "w1-maaaaaaaa"}}}, aaaaaaaa).

test(own_machine_stays, [setup(setenv('LPS_MACHINE_ID', aaaaaaaa)), cleanup(off), fail]) :-
    replay_machine([], _{session: "s1-maaaaaaaa"}, _).

test(already_replayed_stays, [setup(setenv('LPS_MACHINE_ID', bbbbbbbb)), cleanup(off), fail]) :-
    replay_machine([fly_replay_src('instance=x')], _{session: "s1-maaaaaaaa"}, _).

test(big_body_stays, [setup(setenv('LPS_MACHINE_ID', bbbbbbbb)), cleanup(off), fail]) :-
    replay_machine([content_length(2000000)], _{session: "s1-maaaaaaaa"}, _).

test(replay_off, [setup((setenv('LPS_MACHINE_ID', bbbbbbbb), setenv('LPS_MACHINE_REPLAY', off))), cleanup(off), fail]) :-
    replay_machine([], _{session: "s1-maaaaaaaa"}, _).

test(off_fly_no_replay, [setup(off), fail]) :-
    replay_machine([], _{session: "s1-maaaaaaaa"}, _).

:- end_tests(lps_machine).
