/* languages_test.pl — Logical English for LPS in a language other than English.

   A program for LPS says the same thing in every language of Logical
   English: only the keywords and the author's own words change. So the test
   is exact. Each program of examples/de/ (Logisches Deutsch) and of
   examples/pt/ (Português Lógico) is the translation of a program of
   examples/le/, with the same names after `bekannt als` / `conhecido como`
   / `known as`, and LE2 must read both into the same program:
   the same declarations, rules, laws, constraints and observations, term by
   term (up to the names of variables).

   The German programs are written as German is written. That is what this
   checks: the verb at the end of a clause after `wenn` and `dass` and first
   after `dann` and `anfangs`, the time in the middle of the sentence ("wird
   von einem ersten Zeitpunkt bis zu einem zweiten Zeitpunkt bekämpft"), the
   endings of "ein erster / der erste / dem ersten Zeitpunkt", `vom` and
   `zum`, the commas between clauses, a capital at the start of a sentence,
   the genitive ("der Kontostand des Zahlers", "der Kontostand von Bob"),
   `nicht mehr` as a negation, `wenn … dann` as a causal law where the
   conclusion only changes fluents, and an update of a fluent whose verb is
   not "ist" (LE2's i18n/languages.csv: word_order, inflection_endings,
   noun_endings, clause_commas, contractions, sentence_capitals,
   genitive_preposition, negation_words).

   Needs an LE2 checkout:

     LPS_LE2_LIB=/LogicalEnglish2 ./myswipl.sh -q -g "consult('tools/languages_test.pl')" -g "langt:main" -t halt
*/

:- module(langt, [main/0]).

:- use_module('../src/edges/lps_le').
:- use_module(library(lists)).
:- use_module(library(readutil)).

:- dynamic failures/1.
failures(0).

%   pair(Translation, English): the same program in the two languages.
pair('examples/de/feuer.le',        'examples/le/fire_simple.le').
pair('examples/de/ueberweisung.le', 'examples/le/bank_transfer.le').
pair('examples/pt/incendio.le',      'examples/le/fire_simple.le').
pair('examples/pt/transferencia.le', 'examples/le/bank_transfer.le').
pair('examples/es/incendio.le',      'examples/le/fire_simple.le').
pair('examples/es/transferencia.le', 'examples/le/bank_transfer.le').
pair('examples/fr/incendie.le',      'examples/le/fire_simple.le').
pair('examples/fr/virement.le',      'examples/le/bank_transfer.le').
pair('examples/it/incendio.le',      'examples/le/fire_simple.le').
pair('examples/it/bonifico.le',      'examples/le/bank_transfer.le').

main :-
	(   lps_le_available(lib(_))
	->  retractall(failures(_)), assertz(failures(0)),
	    forall(pair(De, En), run_pair(De, En)),
	    failures(N),
	    (   N =:= 0
	    ->  format('languages: all tests pass~n', [])
	    ;   format('languages: ~w FAILED~n', [N]), halt(1)
	    )
	;   format('languages: skipped (set LPS_LE2_LIB to an LE2 checkout)~n', [])
	).

run_pair(De, En) :-
	(   catch(same_program(De, En), E, (print_message(error, E), fail))
	->  format('  ok    ~w says what ~w says~n', [De, En])
	;   format('  FAIL  ~w and ~w differ~n', [De, En]),
	    retract(failures(N0)), N is N0 + 1, assertz(failures(N))
	).

same_program(De, En) :-
	program_terms(De, TsDe0),
	program_terms(En, TsEn0),
	%  The names of people have a capital in German ("Bob") and none in the
	%  English originals ("bob"): the two are compared without capitals.
	maplist(lower_names, TsDe0, TsDe),
	maplist(lower_names, TsEn0, TsEn),
	(   TsDe =@= TsEn
	->  true
	;   forall(( nth1(I, TsDe, T), \+ ( nth1(I, TsEn, U), T =@= U ) ),
		   ( \+ \+ ( numbervars(T, 0, _), format('    only in ~w: ~q~n', [De, T]) ) )),
	    forall(( nth1(I, TsEn, T), \+ ( nth1(I, TsDe, U), T =@= U ) ),
		   ( \+ \+ ( numbervars(T, 0, _), format('    only in ~w: ~q~n', [En, T]) ) )),
	    fail
	).

%   The program a document is read into, as a list of terms, with no error.
program_terms(Rel, Terms) :-
	root(Root),
	atomic_list_concat([Root, '/', Rel], File),
	lps_le_translate(File, Text, _Provenance, Diags),
	(   member(diag(error, K, _, M, _), Diags)
	->  format('    ~w: ~w: ~w~n', [Rel, K, M]), fail
	;   true
	),
	text_terms(Text, Terms).

lower_names(T, T) :- var(T), !.
lower_names(T0, T) :- atom(T0), !, downcase_atom(T0, T).
lower_names(T0, T) :- compound(T0), !,
	T0 =.. [F|As0], maplist(lower_names, As0, As), T =.. [F|As].
lower_names(T, T).

text_terms(Text, Terms) :-
	setup_call_cleanup(
	    open_string(Text, S),
	    read_all(S, Terms),
	    close(S)).

read_all(S, Terms) :-
	read_term(S, T, []),
	(   T == end_of_file
	->  Terms = []
	;   Terms = [T|Ts], read_all(S, Ts)
	).

root(Root) :-
	module_property(langt, file(Me)),
	file_directory_name(Me, Tools),
	file_directory_name(Tools, Root).
