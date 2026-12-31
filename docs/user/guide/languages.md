# Logical English for LPS in other languages

*Kind: guide · Audience: authors who write LPS programs in a language that is not English · Status: current (checked 2026-12-08)*

You can write an LPS program in Logical English (LE), the sentences of a natural
language, in six languages. Each language has its own version of Logical English:

| Language | Name of its Logical English | First sentence of an LPS program |
|---|---|---|
| English | Logical English | `the target language is: lps.` |
| Portuguese | Português Lógico | `a linguagem alvo é: lps.` |
| Spanish | Español Lógico | `el lenguaje objetivo es: lps.` |
| French | Français Logique | `la langue cible est: lps.` |
| Italian | Italiano Logico | `il linguaggio obiettivo è: lps.` |
| German | Logisches Deutsch | `die Zielsprache ist: lps.` |

A program has the same meaning in each language. Only two things change: the
keywords, and the words that you choose for the sentences of the program. LPS2
reads a `.le` file with Logical English 2 (LE2), the sister system that holds the
keywords of each language, so LPS2 needs an LE2 installation to open a `.le` file
in any language.

This page has two parts. The first part gives the keywords that an LPS program
shares with a program that has no time. The second part gives the keywords that
only an LPS program has.

## Contents

- [The keywords of timeless Logical English](#the-keywords-of-timeless-logical-english)
- [The keywords that LPS adds](#the-keywords-that-lps-adds)
- [A program in Logisches Deutsch](#a-program-in-logisches-deutsch)
- [German sentences](#german-sentences)
- [Numbers](#numbers)
- [Where the examples are](#where-the-examples-are)
- [See also](#see-also)

## The keywords of timeless Logical English

A *timeless* program is a program of rules and facts with no time in it: its first
sentence ends in `prolog.`, and it answers queries. An LPS program uses the same
keywords for its templates, rules, scenarios and queries (the
[glossary](../reference/glossary.md) defines each of these words).

The table gives the main form of each keyword. Where a keyword has other forms,
the table shows them after a comma.

| | English | Português | Español | Français | Italiano | Deutsch |
|---|---|---|---|---|---|---|
| the first sentence | `the target language is` | `a linguagem alvo é` | `el lenguaje objetivo es` | `la langue cible est` | `il linguaggio obiettivo è` | `die Zielsprache ist` |
| templates | `the templates are` | `os modelos são` | `las plantillas son` | `les modèles sont` | `i modelli sono` | `die Vorlagen sind` |
| the knowledge base | `the knowledge base` | `a base de conhecimento` | `la base de conocimiento` | `la base de connaissances` | `la base di conoscenza` | `die Wissensbasis` |
| … includes | `includes` | `inclui` | `incluye` | `comprend` | `include` | `enthält` |
| if | `if` | `se` | `si` | `si` | `se` | `wenn`, `falls` |
| and | `and` | `e` | `y` | `et` | `e` | `und` |
| or | `or` | `ou` | `o` | `ou` | `o` | `oder` |
| negation | `it is not the case that` | `não é o caso que` | `no es el caso que` | `il n'est pas vrai que` | `non è il caso che` | `es ist nicht der Fall, dass` |
| for all cases | `for all cases in which` | `para todos os casos em que` | `para todos los casos en que` | `pour tous les cas où` | `per tutti i casi in cui` | `für alle Fälle, in denen` |
| … it is the case that | `it is the case that` | `é o caso que` | `es el caso que` | `il est avéré que` | `è il caso che` | `ist es der Fall, dass` |
| scenario | `scenario` | `cenário` | `escenario` | `scénario` | `scenario` | `Szenario` |
| query | `query` | `consulta` | `consulta` | `requête` | `interrogazione` | `Abfrage` |
| expects | `expects` | `espera` | `espera` | `attend` | `attende` | `erwartet` |
| answers | `answers` | `respostas` | `respuestas` | `les réponses` | `risposte` | `die Antworten` |
| known as | `known as` | `conhecido como` | `conocido como` | `connu comme` | `noto come` | `bekannt als` |
| which | `which` | `qual` | `cuál` | `quel` | `quale` | `welcher` |

LE2's guide [Logical English in other languages](https://le2.logicalcontracts.com/docs/user/guide/languages)
gives the other keywords of timeless Logical English, and the rules for numbers
and dates. LE2 also has a short tutorial and a full reference written in each
language:

| Language | Tutorial | Reference |
|---|---|---|
| Português Lógico | [Introdução ao Português Lógico](https://le2.logicalcontracts.com/docs/user/tutorials/intro-pt.md) | [Referência do Português Lógico](https://le2.logicalcontracts.com/docs/user/reference/language.pt.md) |
| Español Lógico | [Introducción al Español Lógico](https://le2.logicalcontracts.com/docs/user/tutorials/intro-es.md) | [Referencia del Español Lógico](https://le2.logicalcontracts.com/docs/user/reference/language.es.md) |
| Français Logique | [Introduction au Français Logique](https://le2.logicalcontracts.com/docs/user/tutorials/intro-fr.md) | [Référence du Français Logique](https://le2.logicalcontracts.com/docs/user/reference/language.fr.md) |
| Italiano Logico | [Introduzione all'Italiano Logico](https://le2.logicalcontracts.com/docs/user/tutorials/intro-it.md) | [Riferimento dell'Italiano Logico](https://le2.logicalcontracts.com/docs/user/reference/language.it.md) |
| Logisches Deutsch | [Einführung in Logisches Deutsch](https://le2.logicalcontracts.com/docs/user/tutorials/intro-de.md) | [Referenz zu Logisches Deutsch](https://le2.logicalcontracts.com/docs/user/reference/language.de.md) |

These tutorials and references teach timeless programs; the keywords below are
the ones that an LPS program adds.

## The keywords that LPS adds

An LPS program describes things that change in time. A *fluent* is a fact that is
true for a period of time. An *event* is something that occurs between two times.
An *action* is an event that the program does. A *reactive rule* says what the
program does when something becomes true, a *causal law* says how an event changes
a fluent, and a *constraint* says what must not occur.

| | English | Português | Español | Français | Italiano | Deutsch |
|---|---|---|---|---|---|---|
| fluents | `the fluents are` | `os fluentes são` | `los fluentes son` | `les fluents sont` | `i fluenti sono` | `die Fluenten sind` |
| events | `the events are` | `os eventos são` | `los eventos son` | `les événements sont` | `gli eventi sono` | `die Ereignisse sind` |
| actions | `the actions are` | `as ações são` | `las acciones son` | `les actions sont` | `le azioni sono` | `die Aktionen sind` |
| at the start | `initially` | `inicialmente` | `inicialmente` | `initialement` | `inizialmente` | `anfangs` |
| reactive rule: if | `if` | `se` | `si` | `si` | `se` | `wenn`, `falls` |
| … then | `then` | `então` | `entonces` | `alors` | `allora` | `dann` |
| causal law: when | `when` | `quando` | `cuando` | `quand` | `quando` | `sobald` |
| constraint | `it must not be true that`, `it is not the case that` | `não pode ser verdade que`, `não é o caso que` | `no puede ser cierto que`, `no es el caso que` | `il ne doit pas être vrai que`, `il n'est pas vrai que` | `non deve essere vero che`, `non è il caso che` | `es darf nicht sein, dass`, `es ist nicht der Fall, dass` |
| goal | `the goal is that` | `o objetivo é que` | `el objetivo es que` | `le but est que` | `l'obiettivo è che` | `das Ziel ist, dass` |
| update: that is | `that is` | `que é` | `que es` | `qui est` | `che è` | `das ist` |
| … becomes | `becomes` | `torna-se` | `se convierte en` | `devient` | `diventa` | `wird zu` |
| time: at | `at` | `em` | `en` | `à` | `a` | `zu` |
| time: from | `from` | `de` | `desde` | `de` | `da` | `von` |
| … to | `to` | `até` | `hasta` | `jusqu'à` | `fino a` | `bis zu` |
| the noun of a time | `time` | `tempo`, `momento`, `instante` | `tiempo`, `momento`, `instante` | `temps`, `moment`, `instant` | `tempo`, `momento`, `istante` | `Zeitpunkt`, `Zeit`, `Moment` |
| the maximum time | `the maximum time is` | `o tempo máximo é` | `el tiempo máximo es` | `le temps maximum est` | `il tempo massimo è` | `die maximale Zeit ist` |
| the maximum real time | `the maximum real time is` | `o tempo real máximo é` | `el tiempo real máximo es` | `le temps réel maximum est` | `il tempo reale massimo è` | `die maximale Echtzeit ist` |
| the minimum cycle time | `the minimum cycle time is` | `o tempo mínimo de ciclo é` | `el tiempo mínimo de ciclo es` | `le temps de cycle minimum est` | `il tempo minimo di ciclo è` | `die minimale Zykluszeit ist` |
| replace a law | `this law replaces law` | `esta lei substitui a lei` | `esta ley sustituye la ley` | `cette loi remplace la loi` | `questa legge sostituisce la legge` | `diese Kausalregel ersetzt die Kausalregel` |
| replace a constraint | `this constraint replaces constraint` | `esta restrição substitui a restrição` | `esta restricción sustituye la restricción` | `cette contrainte remplace la contrainte` | `questo vincolo sostituisce il vincolo` | `diese Integritätsbedingung ersetzt die Integritätsbedingung` |
| default value | `by default` | `por omissão` | `por defecto` | `par défaut` | `per impostazione predefinita` | `als Standardwert` |

The reference [Logical English for LPS](../reference/le-for-lps.md) describes each
of these constructs in English.

## A program in Logisches Deutsch

The example `examples/de/feuer.le` is the German version of
`examples/le/fire_simple.le`:

<!-- from: examples/de/feuer.le -->
```
Die Zielsprache ist: lps.

% Die kleinste interessante reaktive Regel, in Logischem Deutsch.
% Deutsche Fassung von ../le/fire_simple.le.

Die maximale Zeit ist 5.

Die Ereignisse sind:
    das Feuer wird bekämpft; bekannt als deal_with_fire.

Die Aktionen sind:
    das Feuer wird gelöscht; bekannt als eliminate.
    alle fliehen; bekannt als escape.

Die Fluenten sind:
    es gibt ein Feuer; bekannt als fire.

Die Wissensbasis Feuer enthält:

Anfangs gibt es ein Feuer.

Wenn es zu einem ersten Zeitpunkt ein Feuer gibt,
dann wird das Feuer vom ersten Zeitpunkt bis zu einem zweiten Zeitpunkt bekämpft.

Das Feuer wird von einem ersten Zeitpunkt bis zu einem zweiten Zeitpunkt bekämpft,
wenn das Feuer vom ersten Zeitpunkt bis zum zweiten Zeitpunkt gelöscht wird.

Das Feuer wird von einem ersten Zeitpunkt bis zu einem zweiten Zeitpunkt bekämpft,
wenn alle vom ersten Zeitpunkt bis zum zweiten Zeitpunkt fliehen.

Wenn das Feuer gelöscht wird,
dann gibt es nicht mehr ein Feuer.
```

To compare the German program with the English one:

1. Open the example `de/feuer` in the IDE.
2. Click **Run**. The **Timeline** shows the fire at time 1, and the event
   `deal_with_fire` from time 1 to time 2.
3. Open the example `le/fire_simple` in a second tab and click **Run**.

The two timelines are the same. The names after `bekannt als` are the names after
`known as` in the English program, and LPS2 reads the two programs into the same
rules.

## German sentences

German changes the position of the verb and the endings of words. Logisches
Deutsch reads these sentences as German writes them:

- A template is a main clause, with its verb in the second position: `das
  Feuer wird bekämpft`.
- After `wenn`, `falls`, `sobald` and `dass`, the verb is at the end: `wenn
  das Feuer … gelöscht wird`, `dass es ein Feuer gibt`.
- After `dann` and `anfangs`, the verb comes immediately, before the subject:
  `dann wird das Feuer … bekämpft`, `Anfangs gibt es ein Feuer`.
- The time comes before the last words of the sentence: `das Feuer wird von
  einem ersten Zeitpunkt bis zu einem zweiten Zeitpunkt bekämpft`. A time at the
  end of the sentence is also accepted.
- The noun of a time is `Zeitpunkt` (or `Zeit`, or `Moment`). `ein erster
  Zeitpunkt`, `der erste Zeitpunkt` and `dem ersten Zeitpunkt` are the same time.
- `vom` and `zum` are read as `von dem` and `zu dem`: `vom ersten Zeitpunkt bis
  zum zweiten Zeitpunkt`.
- A comma between clauses is permitted before `wenn`, `dann`, `dass` and `und`.
  The tables above show `es ist nicht der Fall, dass` with its comma, but the
  comma is not part of the keyword.
- The first word of a sentence can have a capital letter: `Die Fluenten sind:`,
  `Wenn …`, `Anfangs …`.
- `wenn` means both "if" and "when". A rule `wenn … dann …` whose conclusion
  names an event or an action is a reactive rule. A rule `wenn <an event> dann …`
  whose conclusion only says which fluents become true or false is a causal law,
  like a rule with `sobald`: `Wenn das Feuer gelöscht wird, dann gibt es nicht
  mehr ein Feuer.`
- `nicht mehr` and `nicht` are a negation. In the conclusion of a causal law,
  `nicht mehr` says that the fluent stops: `dann ist die Rechnung nicht mehr
  offen`. `kein` is not read as a negation.
- Write a fluent about a person's property with a genitive: `der Kontostand
  *einer Person* beträgt *einen Betrag*`. Then `der Kontostand des Zahlers` and
  `der Kontostand von Bob` are sentences of that fluent.
- An update has two forms. In the first, the fluent comes first, then `das ist`
  and the old value, then `wird zu` and the new value: `der Kontostand des
  Zahlers, das ist eine Zahl Z, wird zu Z - B`. After `dann`, the verb `wird`
  comes first: `dann wird der Kontostand des Empfängers, das ist eine Zahl E, zu
  E + B`. A variable named with a letter (`eine Zahl Z`) makes the calculation
  easy to read.
- A causal law needs `dann`: `Sobald das Feuer gelöscht wird, gibt es nicht
  mehr ein Feuer.` is not read.

[LE2's guide](https://le2.logicalcontracts.com/docs/user/guide/languages#german-the-sentences-of-logisches-deutsch)
gives all the rules of Logisches Deutsch, and the sentences that it does not read.

In the other four languages, the words of a sentence have the order of the
template, and the time is at the end of the sentence, as in English: `o incêndio
é combatido de um primeiro momento até um segundo momento`. The usual
contractions of each language are read as the two words they join, also in a
time:

- Portuguese: `do primeiro momento`, `num primeiro momento`, `até ao segundo
  momento`, and the update keyword `torna-se`.
- Spanish: `del beneficiario`, `al beneficiario`; the order words `primer` and
  `tercer` (`un primer momento`) as well as `primero` and `tercero`.
- French: `d'un premier moment`, `du premier moment`, `jusqu'au deuxième moment`,
  `des`.
- Italian: `dal primo momento`, `fino al secondo momento`, `dell'ordinante`,
  `all'importo`.

The programs in Portuguese, Spanish, French and Italian write names in lower
case (`bob`, `fariba`), as the English examples do, because a name with a capital
letter is read as a variable in some places.

## Numbers

In Portuguese, Spanish, French, Italian and German, a comma between two digits is
the decimal comma: `1,5` is one and a half. A point divides the thousands:
`1.250.000`. In every language, a time in a scenario is a whole number: `Fariba
überweist 10 an Bob von 1 bis 2`.

## Where the examples are

- `examples/de/`: two programs in Logisches Deutsch, `feuer` and `ueberweisung`.
- `examples/es/`: two programs in Español Lógico, `incendio` and `transferencia`.
- `examples/fr/`: two programs in Français Logique, `incendie` and `virement`.
- `examples/it/`: two programs in Italiano Logico, `incendio` and `bonifico`.
- `examples/pt/`: two programs in Português Lógico, `incendio` and `transferencia`.
- `examples/le/`: the programs in English.

Each program in another language is the translation of `examples/le/fire_simple.le`
(the fire) or of `examples/le/bank_transfer.le` (the bank transfer), and
`tools/languages_test.pl` checks that it is read into the same program.

## See also

- [Logical English for LPS](../reference/le-for-lps.md): the reference, in English.
- [Using the editor](ide.md): the IDE's manual.
- [Logical English in other languages](https://le2.logicalcontracts.com/docs/user/guide/languages):
  LE2's guide, with the rules of each language.
- LE2's tutorials and references in each language: see the table in
  [The keywords of timeless Logical English](#the-keywords-of-timeless-logical-english).
