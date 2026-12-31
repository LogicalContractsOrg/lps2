# Migration ledger: multiparty

Source: a Daml project (Daml 3, Canton) — daml/MultiplePartyAgreement.daml, daml/Utilities.daml
Translator: the Daml translator
Date: 2026-12-31

## Summary

| Verdict | Source elements |
|---|---|
| encoded | 9 |
| approximated | 2 |
| residue | 0 |
| **total** | 11 |

Fidelity: 0 source test(s) translated to scenarios; not run.

A source element is **encoded** when a documented mapping rule translated it with its meaning unchanged, **approximated** when the mapping changes its meaning in a documented way (see the note), and **residue** when it was not translated: it is marked in the program (`% RESIDUE <id> BEGIN ... END`) for the LE Contract Assistant or a person.

## Source elements

| Source element | Kind | Verdict | Mapping | In the program | Note |
|---|---|---|---|---|---|
| template Agreement | template | encoded | template -> a fluent keyed by the contract id; create -> an action (initiates it) | agreement |  |
| template Pending | template | encoded | template -> a fluent keyed by the contract id; create -> an action (initiates it) | pending |  |
| signatory signatories of Agreement | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | Agreement |  |
| signatory alreadySigned of Pending | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | Pending |  |
| observer finalContract.signatories of Pending | observer | approximated | observer -> not in the twin: who sees a contract is Daml's privacy model, not its state | Pending |  |
| ensure unique signatories (Agreement) | ensure | encoded | ensure -> an integrity constraint on every create | Agreement |  |
| ensure unique alreadySigned (Pending) | ensure | encoded | ensure -> an integrity constraint on every create | Pending |  |
| consuming choice Pending.Sign | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | sign |  |
| consuming choice Pending.Finalize | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | finalize |  |
| script fun(MultiplePartyAgreement,multiplePartyAgreementTest,[],do([bind(parties as list([var(person1),var(person2),var(person3),var(person4)]),app(var(makePartiesFrom),[list([str(Alice),str(Bob),str(Clare),str(Dave)])])),let([finalContract-rec(con(Agreement),[signatories-var(parties)])]),bind(var(initialFailTest),app(var(submitMustFail),[var(person1),do([expr(app(var(createCmd),[rec(con(Pending),[finalContract-var(finalContract),alreadySigned-list([var(person1),var(person2)])])]))])])),bind(var(pending),app(var(submit),[var(person1),do([expr(app(var(createCmd),[rec(con(Pending),[finalContract-var(finalContract),alreadySigned-list([var(person1)])])]))])])),bind(var(pending),app(var(submit),[var(person2),do([expr(app(var(exerciseCmd),[var(pending),rec(con(Sign),[signer-var(person2)])]))])])),bind(var(pending),app(var(submit),[var(person3),do([expr(app(var(exerciseCmd),[var(pending),rec(con(Sign),[signer-var(person3)])]))])])),bind(var(pending),app(var(submit),[var(person4),do([expr(app(var(exerciseCmd),[var(pending),rec(con(Sign),[signer-var(person4)])]))])])),bind(var(pendingFailTest),app(var(submitMustFail),[var(person3),do([expr(app(var(exerciseCmd),[var(pending),rec(con(Sign),[signer-var(person3)])]))])])),bind(var(pendingFailTest),app(var(submitMustFail),[var(person3),do([expr(app(var(exerciseCmd),[var(pending),rec(con(Sign),[signer-var(person4)])]))])])),expr(app(var(submit),[var(person1),do([expr(app(var(exerciseCmd),[var(pending),rec(con(Finalize),[signer-var(person1)])]))])]))])) | script | encoded | a Daml Script -> a scenario (its commands observed one per cycle) | fun(MultiplePartyAgreement,multiplePartyAgreementTest,[],do([bind(parties as list([var(person1),var(person2),var(person3),var(person4)]),app(var(makePartiesFrom),[list([str(Alice),str(Bob),str(Clare),str(Dave)])])),let([finalContract-rec(con(Agreement),[signatories-var(parties)])]),bind(var(initialFailTest),app(var(submitMustFail),[var(person1),do([expr(app(var(createCmd),[rec(con(Pending),[finalContract-var(finalContract),alreadySigned-list([var(person1),var(person2)])])]))])])),bind(var(pending),app(var(submit),[var(person1),do([expr(app(var(createCmd),[rec(con(Pending),[finalContract-var(finalContract),alreadySigned-list([var(person1)])])]))])])),bind(var(pending),app(var(submit),[var(person2),do([expr(app(var(exerciseCmd),[var(pending),rec(con(Sign),[signer-var(person2)])]))])])),bind(var(pending),app(var(submit),[var(person3),do([expr(app(var(exerciseCmd),[var(pending),rec(con(Sign),[signer-var(person3)])]))])])),bind(var(pending),app(var(submit),[var(person4),do([expr(app(var(exerciseCmd),[var(pending),rec(con(Sign),[signer-var(person4)])]))])])),bind(var(pendingFailTest),app(var(submitMustFail),[var(person3),do([expr(app(var(exerciseCmd),[var(pending),rec(con(Sign),[signer-var(person3)])]))])])),bind(var(pendingFailTest),app(var(submitMustFail),[var(person3),do([expr(app(var(exerciseCmd),[var(pending),rec(con(Sign),[signer-var(person4)])]))])])),expr(app(var(submit),[var(person1),do([expr(app(var(exerciseCmd),[var(pending),rec(con(Finalize),[signer-var(person1)])]))])]))])) |  |
| `sort a == sort b` -> the two lists have the same members: Daml's test where neither list repeats a member (as `ensure unique` makes them) | note | approximated | `sort a == sort b` -> the two lists have the same members: Daml's test where neither list repeats a member (as `ensure unique` makes them) |  |  |

## Wording to review

8 sentence(s) have a place without a good name: it is called *a value* because the source's own name repeats a word of the sentence, or it still repeats one. The meaning is not affected; a better wording is a person's to give.

- `the final contract signatories of *a pending* is *a value*`
- `the already signed of *a pending* is *a value*`
- `*a party* creates *an agreement* with signatories party list *a value*`
- `*a party* creates the pending *a pending* with final contract signatories party list *a final contract signatories party list* and already signed party list *an already signed party list*`
- `*a party* archives the agreement *an agreement*`
- `*a party* archives the pending *a pending*`
- `*a party* exercises sign on the pending *a pending* with signer *a value* creating *a second pending*`
- `*a party* exercises finalize on the pending *a pending* with signer *a value* creating *an agreement*`

