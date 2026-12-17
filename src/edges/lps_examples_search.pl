/*  lps_examples_search.pl — the examples' search: by name, by declaration,
    or through the text.

    "Open example from server" and the start page's search box ask here, as
    LE2's le_examples_search.pl answers the Logical English editor; the two
    modules take the same shape and the same words (lps_docs_search.pl's
    words/2: folded, without accents, stemmed), and differ in what counts as a
    declaration. A query is a few words, or a phrase in quotes, and a scope:
    the names (the program's path and its title, its first comment), the
    declarations (`fluents`, `events` and `actions` in an LPS program; the
    templates, fluents, events and the other declaration sections of a
    Logical English document), the text (everything), or all three, the
    default. Every word must occur in the scope; a program scores by the
    words it has, each weighted by how rare it is among the examples, and a
    name counts for more than a declaration, a declaration for more than a
    line of text.

    The index is a Prolog term: for each program, the set of the words of
    each field. The deployment's build writes it (`write_index/0`: the
    Dockerfile and wasm/build.sh, to `examples/search-index.fast`, a
    fast-term file that is not committed), and the first search reads it in
    a few milliseconds, provided the files it was built from are the ones
    present (their paths, relative to this repository, and their sizes are
    its stamp). Listing the files to compute the stamp is the slow part of
    a search, so the index also carries the modification times of the
    programs and of the folders listed: while they are unchanged, a search
    uses the index without listing anything (index/1). Without the file it
    is built on the spot, in a few seconds,
    and kept in the process; either way it is rebuilt when a file changes.
    Phrases and the line shown with a hit are read from the hit's own file.
    Paths in the index are relative to the repository, so an index written
    on one machine is read on another. */

:- module(lps_examples_search, [
    examples_search/3,          % +Query, +Options, -Hits
    examples_index_size/1,      % -N
    write_index/0,              % the deployment's build
    write_index/2,              % +File, +Options
    declaration_lines/3         % +Extension, +Text, -Lines
]).

:- use_module(library(lists)).
:- use_module(library(apply)).
:- use_module(library(pairs)).
:- use_module(library(ordsets)).
:- use_module(library(aggregate)).
:- use_module(library(readutil)).
:- use_module(lps_docs_search, [words/2, parse_query/3]).

:- dynamic index_cache/3.       % Stamp, QuickStamp, Index

%!  examples_search(+Query, +Options, -Hits) is det.
%
%   Hits: dicts {name, title, field, snippet, score}, best first. Options:
%   scope(all|name|templates|text) (default all; `templates` is the
%   declarations), limit(N) (default 40).
examples_search(Query, Options, Hits) :-
    option_(scope(Scope), Options, all),
    option_(limit(Limit), Options, 40),
    parse_query(Query, Terms, Phrases),
    (   Terms == [], Phrases == []
    ->  Hits = []
    ;   index(index(N, DF, Entries)),
        maplist(term_info(N, DF), Terms, TI),
        findall(T-W, member(t(T, W, _), TI), TW),
        scope_fields(Scope, Fields),
        findall(k(Score, Short)-Hit,
                ( member(E, Entries),
                  listable(E),
                  entry_hit(E, Fields, TI, Phrases, Score, Hit),
                  %  on a tie, the shorter name first: the one nearest the words typed
                  E = ex(EName, _, _, _, _, _, _), atom_length(EName, NL), Short is -NL ),
                Scored0),
        keysort(Scored0, Scored1), reverse(Scored1, Scored),
        take(Limit, Scored, Taken),
        findall(_{name: Name, title: Title, field: Field, snippet: Snippet, score: S},
                ( member(k(S, _)-hit(Name, Rel, Title, Field, TLines), Taken),
                  snippet(Field, TW, Phrases, Title, TLines, Rel, Snippet) ),
                Hits)
    ).

option_(Opt, Options, _) :- memberchk(Opt, Options), !.
option_(Opt, _, Default) :- arg(1, Opt, Default).

take(_, [], []) :- !.
take(0, _, []) :- !.
take(N, [X|Xs], [X|Ys]) :- N1 is N - 1, take(N1, Xs, Ys).

term_info(N, DF, Term, t(Term, W, Prefixed)) :-
    prefixed_words(DF, Term, Prefixed),
    (   memberchk(Term-D0, DF) -> D = D0
    ;   Prefixed \== []
    ->  aggregate_all(max(C), ( member(X, Prefixed), memberchk(X-C, DF) ), D)
    ;   D = 0
    ),
    W is log(1 + N / (D + 1)).

%   A word of the query may be the start of a word, as it is while the
%   word is being typed ("citiz" for "citizenship"): the words of the
%   examples it begins, from three letters on. A whole word still scores
%   more than a word it begins (term_scores/7).
prefixed_words(DF, Term, Prefixed) :-
    (   atom_length(Term, L), L >= 3
    ->  findall(X, ( member(X-_, DF), X \== Term, sub_atom(X, 0, _, _, Term) ), Prefixed)
    ;   Prefixed = []
    ).

scope_fields(name,      [name-3]).
scope_fields(templates, [templates-2]).
scope_fields(text,      [text-1]).
scope_fields(all,       [name-3, templates-2, text-1]).

%   A `.drl` is listed only where the Drools reader is loaded for this
%   visitor, and lpsPlus's examples only for a visitor with the licence
%   that opens them (lps_api.pl, example_list/1): the search answers the
%   same.
listable(ex(Name, Rel, _, _, _, _, _)) :-
    file_name_extension(_, Ext, Rel),
    ( Ext == drl -> lps_plus:lps_plus_available(drools) ; true ),
    lps_api:example_visible(Name).

%   An entry is a hit when every term occurs in one of the fields, and every
%   phrase occurs, in order, in one of them (read from the file: the index
%   holds sets of words, not their order); it scores by each term's weight
%   times the boost of the best field that has it, and is reported under
%   that best field.
entry_hit(ex(Name, Rel, Title, FW, TW, XW, TLines), Fields, Terms, Phrases, Score, hit(Name, Rel, Title, Field, TLines)) :-
    term_scores(Terms, Fields, FW, TW, XW, Scores, BestFields),
    length(Terms, NT), length(Scores, NT),
    Scores \== [],
    phrases_occur(Phrases, Fields, Name, Title, TLines, Rel),
    sum_list(Scores, Score),
    best_field(BestFields, Field).

term_scores([], _, _, _, _, [], []).
term_scores([t(T, W, Prefixed)|Ts], Fields, FW, TW, XW, Scores, Bests) :-
    findall(B-F, ( member(F-B0, Fields), field_set(F, FW, TW, XW, Set),
                   (   ord_memberchk(T, Set) -> B = B0
                   ;   ord_intersect(Prefixed, Set) -> B is B0 / 2
                   ) ), BFs),
    (   BFs == []
    ->  Scores = Scores1, Bests = Bests1
    ;   max_member(B-F, BFs),
        S is W * B,
        Scores = [S|Scores1], Bests = [F|Bests1]
    ),
    term_scores(Ts, Fields, FW, TW, XW, Scores1, Bests1).

field_set(name, FW, _, _, FW).
field_set(templates, _, TW, _, TW).
field_set(text, _, _, XW, XW).

best_field(Fields, Best) :-
    ( memberchk(name, Fields) -> Best = name
    ; memberchk(templates, Fields) -> Best = templates
    ; Best = text ).

phrases_occur([], _, _, _, _, _) :- !.
phrases_occur(Phrases, Fields, Name, Title, TLines, Rel) :-
    findall(F-Seq, ( member(F-_, Fields), field_sequence(F, Name, Title, TLines, Rel, Seq) ), Seqs),
    forall(member(P, Phrases), ( member(_-Seq, Seqs), sublist_(P, Seq) )).

field_sequence(name, Name, Title, _, _, Seq) :- name_words(Name, Title, Seq).
field_sequence(templates, _, _, TLines, _, Seq) :- atomic_list_concat(TLines, ' ', T), words(T, Seq).
field_sequence(text, _, _, _, Rel, Seq) :- file_text(Rel, Text), words(Text, Seq).

sublist_(P, L) :- append(_, R, L), append(P, _, R), !.

snippet(name, Terms, Phrases, Title, TLines, Rel, Snippet) :- !,
    (   Title \== "" -> Snippet = Title
    ;   snippet(text, Terms, Phrases, Title, TLines, Rel, Snippet)
    ).
snippet(templates, Terms, Phrases, _, TLines, _, Snippet) :- !,
    first_line_with(Terms, Phrases, TLines, Snippet).
snippet(text, Terms, Phrases, _, _, Rel, Snippet) :-
    file_text(Rel, Text),
    split_string(Text, "\n", "\r", Lines),
    first_line_with(Terms, Phrases, Lines, Snippet).

first_line_with(Terms, Phrases, Lines, Snippet) :-
    pairs_keys(Terms, Ws0),
    findall(W, member([W|_], Phrases), Ws1),
    append(Ws0, Ws1, Ws),
    (   member(Line, Lines),
        words(Line, LW),
        member(W, Ws), line_has(W, LW)
    ->  normalize_space(string(S0), Line),
        ( string_length(S0, L), L > 160 -> sub_string(S0, 0, 157, _, S1), string_concat(S1, "…", Snippet)
        ; Snippet = S0 )
    ;   Snippet = ""
    ).

line_has(W, LW) :- memberchk(W, LW), !.
line_has(W, LW) :- atom_length(W, L), L >= 3, member(X, LW), sub_atom(X, 0, _, _, W), !.

file_text(Rel, Text) :-
    absolute_of(Rel, File),
    catch(read_file_to_string(File, Text, [encoding(utf8)]), _, Text = "").

%   A path in the index is relative to the repository; the file is under
%   this process's root (lps_api.pl, lps_root/1).
%   A file outside the repository (lpsPlus's examples) is kept absolute.
absolute_of(Rel, File) :-
    (   sub_atom(Rel, 0, 1, _, '/')
    ->  File = Rel
    ;   lps_api:lps_root(Root),
        atomic_list_concat([Root, '/', Rel], File)
    ).

relative_of(File, Rel) :-
    lps_api:lps_root(Root),
    atom_concat(Root, '/', RootSlash),
    (   atom_concat(RootSlash, Rel, File) -> true
    ;   Rel = File
    ).

% ---------------------------------------------------------------------------
% The index

examples_index_size(N) :-
    index(index(N, _, _)).

%!  index_file(-File) is det.
%   Where the deployment's build writes the index, and where a search looks
%   for it: beside the examples.
index_file(File) :-
    absolute_of('examples/search-index.fast', File).

%   The index of the files present. Listing the examples to compute the
%   stamp reads every folder of examples/ and the other trees and the head of
%   every program (about a second, more on a network file system), so a
%   quick stamp stands in for it: the modification times of the folders the
%   listing read and of the programs it found. While those are unchanged no
%   program was added, removed, renamed or edited, and the index in the
%   process, or the one the build wrote, is still right. When any changed,
%   the listing is made again and decides, by the stamp, as before.
index(Index) :-
    (   index_cache(_, Quick, Index0), quick_fresh(Quick)
    ->  Index = Index0
    ;   \+ index_cache(_, _, _),
        prebuilt_index(Stamp0, Quick0, Index0),
        quick_fresh(Quick0)
    ->  cache_index(Stamp0, Quick0, Index0), Index = Index0
    ;   example_files(Triples, Folders),
        stamp(Triples, Stamp),
        quick_stamp(Triples, Folders, Quick),
        (   index_cache(Stamp, _, Index0) -> Index = Index0
        ;   prebuilt_index(Stamp1, _, Index0), Stamp1 == Stamp -> Index = Index0
        ;   build_index(Triples, Index)
        ),
        cache_index(Stamp, Quick, Index)
    ).

cache_index(Stamp, Quick, Index) :-
    retractall(index_cache(_, _, _)),
    assertz(index_cache(Stamp, Quick, Index)).

%   The files the index describes (relative to the repository) with their
%   sizes: the same list where the index was written and where it is read
%   means the same programs.
stamp(Triples, Stamp) :-
    findall(Rel-S, ( member(_-_-Rel, Triples), absolute_of(Rel, F),
                     ( exists_file(F) -> size_file(F, S) ; S = 0 ) ), Stamp0),
    sort(Stamp0, Stamp).

%   quick(FolderTimes, FileTimes), with absolute paths, or none (never
%   fresh: an index written for another file system, the browser's).
quick_stamp(Triples, Folders, quick(FolderTimes, FileTimes)) :-
    findall(D-T, ( member(D, Folders), modified(D, T) ), FolderTimes),
    findall(F-T, ( member(_-_-Rel, Triples), absolute_of(Rel, F), modified(F, T) ), FileTimes).

modified(Path, T) :-
    catch(time_file(Path, T), _, T = 0).

quick_fresh(quick(FolderTimes, FileTimes)) :-
    forall(member(D-T, FolderTimes), modified(D, T)),
    forall(member(F-T, FileTimes), modified(F, T)).

%   The index the build wrote: its stamp, its quick stamp and the index.
prebuilt_index(Stamp, Quick, Index) :-
    index_file(File),
    exists_file(File),
    catch(setup_call_cleanup(open(File, read, In, [type(binary)]),
                             fast_read(In, Term),
                             close(In)),
          _, fail),
    (   Term = search_index(Stamp, Quick, Index) -> true
    ;   Term = search_index(Stamp, Index), Quick = none
    ).

%!  write_index is det.
%!  write_index(+File, +Options) is det.
%
%   Build the index from the files and write it to File (write_index/0: to
%   index_file/1), as a fast term with its stamp. Options: only_list(ListFile)
%   — index only the files named in ListFile, one repository-relative path
%   per line: the browser build's payload list (wasm/build.sh), since that
%   build carries fewer examples than the server.
write_index :-
    index_file(File),
    write_index(File, []).
write_index(File, Options) :-
    %   the file is made first: making it changes its folder's time, which
    %   the quick stamp records; writing over it later does not
    (   exists_file(File) -> true
    ;   setup_call_cleanup(open(File, write, Out0), true, close(Out0))
    ),
    example_files(Triples0, Folders),
    (   memberchk(only_list(ListFile), Options)
    ->  read_file_to_string(ListFile, S, []),
        split_string(S, "\n", " \t\r", Lines0),
        exclude(==(""), Lines0, Lines),
        findall(N-T-Rel, ( member(N-T-Rel, Triples0), atom_string(Rel, RS), memberchk(RS, Lines) ), Triples)
    ;   Triples = Triples0
    ),
    stamp(Triples, Stamp),
    (   memberchk(only_list(_), Options) -> Quick = none
    ;   quick_stamp(Triples, Folders, Quick)
    ),
    build_index(Triples, Index),
    setup_call_cleanup(open(File, write, Out, [type(binary)]),
                       fast_write(Out, search_index(Stamp, Quick, Index)),
                       close(Out)),
    Index = index(N, _, _),
    print_message(informational, format("examples' search index: ~w programs written to ~w", [N, File])).

%   Every example the picker lists, with its title and its file, relative to
%   the repository: lps_api's own listing, read with every door open so that
%   the names are the ones the picker opens (listable/1 decides at search
%   time what a visitor sees).
%   Folders: the folders read to find them (quick_stamp/3).
example_files(Triples, Folders) :-
    lps_api:example_list_all_and_folders(Examples, Folders),
    findall(Name-Title-Rel,
            ( member(E, Examples),
              get_dict(name, E, Name),
              ( get_dict(title, E, Title) -> true ; Title = "" ),
              (   lps_api:example_path(Name, File0), exists_file(File0)
              ->  File = File0
              ;   lps_api:plus_example_path(Name, File)  % whoever is asking
              ),
              exists_file(File),
              relative_of(File, Rel) ),
            Triples0),
    sort(Triples0, Triples).

build_index(Triples, index(N, DF, Entries)) :-
    findall(E, ( member(Name-Title-Rel, Triples), catch(entry(Name, Title, Rel, E), _, fail) ), Entries),
    length(Entries, N),
    findall(W, ( member(ex(_, _, _, FW, TW, XW, _), Entries),
                 ord_union([FW, TW, XW], Set), member(W, Set) ), Ws),
    msort(Ws, Sorted),
    clumped(Sorted, DF).

%   ex(Name, RelativeFile, Title, NameWords, DeclarationWords, TextWords,
%   DeclarationLines), the words as sets.
entry(Name, Title, Rel, ex(Name, Rel, Title, NameSet, TemplSet, TextSet, TLines)) :-
    absolute_of(Rel, File),
    read_file_to_string(File, Text, [encoding(utf8)]),
    name_words(Name, Title, NameWords), sort(NameWords, NameSet),
    file_name_extension(_, Ext, Rel),
    declaration_lines(Ext, Text, TLines),
    atomic_list_concat(TLines, ' ', TText),
    words(TText, TemplWords), sort(TemplWords, TemplSet),
    words(Text, TextWords), sort(TextWords, TextSet).

name_words(Name, Title, Words) :-
    format(string(S0), "~w", [Name]),
    re_replace("[_/\\-.]"/g, " ", S0, S1),
    format(string(S), "~w ~w", [S1, Title]),
    words(S, Words).

%!  declaration_lines(+Extension, +Text, -Lines) is det.
%
%   The declarations of a program. In an LPS program (`pl`, `lps`): the
%   `fluents`, `events` and `actions` declarations, each from its first
%   line to the full stop that ends it. In a Logical English document (`le`):
%   the declaration sections — the templates, the predicates, the ontology,
%   the fluents, the events, the actions, the constants, the functions — in
%   any of the dictionaries' languages, each up to the next section header.
%   Other files (PDDL, Inform 7, DRL): none.
declaration_lines(le, Text, Lines) :- !,
    split_string(Text, "\n", "\r", All),
    le_decl_lines(All, no, Lines).
declaration_lines(Ext, Text, Lines) :-
    memberchk(Ext, [pl, lps]), !,
    split_string(Text, "\n", "\r", All),
    lps_decl_lines(All, no, Lines).
declaration_lines(_, _, []).

lps_decl_lines([], _, []).
lps_decl_lines([L|Ls], In, Out) :-
    normalize_space(string(S), L),
    (   In == no, lps_decl_start(S)
    ->  Out = [S|Out1],
        ( sub_string(S, _, 1, 0, ".") -> In1 = no ; In1 = yes )
    ;   In == yes, S \== ""
    ->  Out = [S|Out1],
        ( sub_string(S, _, 1, 0, ".") -> In1 = no ; In1 = yes )
    ;   Out = Out1, In1 = In
    ),
    lps_decl_lines(Ls, In1, Out1).

lps_decl_start(S) :-
    member(K, ["fluents", "events", "actions"]),
    string_concat(K, Rest, S),
    ( Rest == "" ; sub_string(Rest, 0, 1, _, C), memberchk(C, [" ", "(", "\t"]) ), !.

le_decl_lines([], _, []).
le_decl_lines([L|Ls], In, Out) :-
    (   section_header(L)
    ->  ( declaration_header(L) -> In1 = yes ; In1 = no ),
        Out = Out1
    ;   In1 = In,
        ( In1 == yes, normalize_space(string(S), L), S \== "" -> Out = [S|Out1] ; Out = Out1 )
    ),
    le_decl_lines(Ls, In1, Out1).

section_header(L) :-
    normalize_space(string(S), L),
    sub_string(S, _, 1, 0, ":"),
    \+ sub_string(S, 0, 1, _, "%"),
    split_string(S, " ", "", Ws), length(Ws, N), N =< 12.

declaration_header(L) :-
    words(L, LW),
    declaration_phrase(P),
    sublist_(P, LW), !.

%   The headers' words in the five languages of LE2's dictionaries
%   (i18n/keywords.csv, the `section` rows), stemmed as words/2 stems them.
:- dynamic declaration_phrase_cache/1.
declaration_phrase(P) :-
    (   declaration_phrase_cache(_) -> true
    ;   forall(( declaration_header_text(T), words(T, Ws), Ws \== [] ),
               ( declaration_phrase_cache(Ws) -> true ; assertz(declaration_phrase_cache(Ws)) ))
    ),
    declaration_phrase_cache(P).

declaration_header_text(T) :-
    member(T, ["the templates are", "os modelos são", "las plantillas son", "les modèles sont", "i modelli sono",
               "the predicates are", "os predicados são", "los predicados son", "les prédicats sont", "i predicati sono",
               "the ontology is", "a ontologia é", "la ontología es", "la taxonomie est", "la tassonomia è",
               "the fluents are", "os fluentes são", "los fluentes son", "les fluents sont", "i fluenti sono",
               "the events are", "os eventos são", "los eventos son", "les événements sont", "gli eventi sono",
               "the actions are", "as ações são", "las acciones son", "les actions sont", "le azioni sono",
               "the constants are", "as constantes são", "las constantes son", "les constantes sont", "le costanti sono",
               "the functions are", "as funções são", "las funciones son", "les fonctions sont", "le funzioni sono"]).
