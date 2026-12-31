# Migration ledger: parties

Source: a Daml project (Daml 3, Canton) — daml/Parties.daml
Translator: the Daml translator
Date: 2026-12-31

## Summary

| Verdict | Source elements |
|---|---|
| encoded | 24 |
| approximated | 7 |
| residue | 0 |
| **total** | 31 |

Fidelity: 0 source test(s) translated to scenarios; not run.

A source element is **encoded** when a documented mapping rule translated it with its meaning unchanged, **approximated** when the mapping changes its meaning in a documented way (see the note), and **residue** when it was not translated: it is marked in the program (`% RESIDUE <id> BEGIN ... END`) for the LE Contract Assistant or a person.

## Source elements

| Source element | Kind | Verdict | Mapping | In the program | Note |
|---|---|---|---|---|---|
| template SimpleIou | template | encoded | template -> a fluent keyed by the contract id; create -> an action (initiates it) | simple_iou |  |
| template Iou | template | encoded | template -> a fluent keyed by the contract id; create -> an action (initiates it) | iou |  |
| template IouProposal | template | encoded | template -> a fluent keyed by the contract id; create -> an action (initiates it) | iou_proposal |  |
| template IouTransferProposal | template | encoded | template -> a fluent keyed by the contract id; create -> an action (initiates it) | iou_transfer_proposal |  |
| template IouSender | template | encoded | template -> a fluent keyed by the contract id; create -> an action (initiates it) | iou_sender |  |
| template NonTransitive | template | encoded | template -> a fluent keyed by the contract id; create -> an action (initiates it) | non_transitive |  |
| signatory issuer of SimpleIou | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | SimpleIou |  |
| signatory issuer of Iou | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | Iou |  |
| signatory owner of Iou | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | Iou |  |
| signatory iou.issuer of IouProposal | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | IouProposal |  |
| signatory signatory iou of IouTransferProposal | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | IouTransferProposal |  |
| signatory receiver of IouSender | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | IouSender |  |
| signatory partyA of NonTransitive | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | NonTransitive |  |
| observer iou.owner of IouProposal | observer | approximated | observer -> not in the twin: who sees a contract is Daml's privacy model, not its state | IouProposal |  |
| observer observer iou of IouTransferProposal | observer | approximated | observer -> not in the twin: who sees a contract is Daml's privacy model, not its state | IouTransferProposal |  |
| observer newOwner of IouTransferProposal | observer | approximated | observer -> not in the twin: who sees a contract is Daml's privacy model, not its state | IouTransferProposal |  |
| observer sender of IouSender | observer | approximated | observer -> not in the twin: who sees a contract is Daml's privacy model, not its state | IouSender |  |
| observer partyB of NonTransitive | observer | approximated | observer -> not in the twin: who sees a contract is Daml's privacy model, not its state | NonTransitive |  |
| consuming choice Iou.Transfer | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | transfer |  |
| consuming choice Iou.ProposeTransfer | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | propose_transfer |  |
| consuming choice Iou.Mutual_Transfer | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | mutual_transfer |  |
| consuming choice IouProposal.IouProposal_Accept | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | iou_proposal_accept |  |
| consuming choice IouTransferProposal.IouTransferProposal_Cancel | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | iou_transfer_proposal_cancel |  |
| consuming choice IouTransferProposal.IouTransferProposal_Reject | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | iou_transfer_proposal_reject |  |
| consuming choice IouTransferProposal.IouTransferProposal_Accept | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | iou_transfer_proposal_accept |  |
| nonconsuming choice IouSender.Send_Iou | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | send_iou |  |
| consuming choice NonTransitive.TryA | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | try_a |  |
| consuming choice NonTransitive.TryB | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | try_b |  |
| script fun(Parties,simple_iou_test,[],do([bind(var(alice),app(var(allocateParty),[str(Alice)])),bind(var(bob),app(var(allocateParty),[str(Bob)])),bind(var(iou),app(var(submit),[var(alice),do([expr(app(var(createCmd),[rec(con(SimpleIou),[issuer-var(alice),owner-var(bob),cash-rec(con(Cash),[amount-num(100.0),currency-str(USD)])])]))])])),expr(app(var(passTime),[app(var(days),[num(1)])])),expr(app(var(passTime),[app(var(minutes),[num(10)])])),expr(app(var(submit),[var(alice),do([expr(app(var(archiveCmd),[var(iou)]))])]))])) | script | encoded | a Daml Script -> a scenario (its commands observed one per cycle) | fun(Parties,simple_iou_test,[],do([bind(var(alice),app(var(allocateParty),[str(Alice)])),bind(var(bob),app(var(allocateParty),[str(Bob)])),bind(var(iou),app(var(submit),[var(alice),do([expr(app(var(createCmd),[rec(con(SimpleIou),[issuer-var(alice),owner-var(bob),cash-rec(con(Cash),[amount-num(100.0),currency-str(USD)])])]))])])),expr(app(var(passTime),[app(var(days),[num(1)])])),expr(app(var(passTime),[app(var(minutes),[num(10)])])),expr(app(var(submit),[var(alice),do([expr(app(var(archiveCmd),[var(iou)]))])]))])) |  |
| not observed (a query, an assertion, user management or time): passTime days 1 | script_statement | approximated | a statement with nothing to observe (a query, an assertion, user management, time) | simple_iou_test |  |
| not observed (a query, an assertion, user management or time): passTime minutes 10 | script_statement | approximated | a statement with nothing to observe (a query, an assertion, user management, time) | simple_iou_test |  |

## Wording to review

26 sentence(s) have a place without a good name: it is called *a value* because the source's own name repeats a word of the sentence, or it still repeats one. The meaning is not affected; a better wording is a person's to give.

- `the iou issuer of *an iou proposal* is *a party*`
- `the iou owner of *an iou proposal* is *a party*`
- `the sender of *an iou sender* is *a party*`
- `the iou issuer of *an iou transfer proposal* is *a party*`
- `the iou owner of *an iou transfer proposal* is *a party*`
- `the party a of *a non transitive* is *a party*`
- `the party b of *a non transitive* is *a party*`
- `*a party* creates the simple iou *a simple iou* with issuer *an issuer*, owner *an owner*, cash currency *a cash currency* and cash amount *an amount*`
- `*a party* creates the iou *an iou* with issuer *an issuer*, owner *an owner*, cash currency *a cash currency* and cash amount *an amount*`
- `*a party* creates *an iou proposal* with iou issuer *an iou issuer*, iou owner *an iou owner*, iou cash currency *an iou cash currency* and iou cash amount *an amount*`
- `*a party* creates *an iou transfer proposal* with iou issuer *an iou issuer*, iou owner *an iou owner*, iou cash currency *an iou cash currency*, iou cash amount *an amount* and new owner *a new owner*`
- `*a party* creates *an iou sender* with sender *a sender* and receiver *a receiver*`
- `*a party* creates *a non transitive* with party a *a party a* and party b *a value*`
- `*a party* archives the simple iou *a simple iou*`
- `*a party* archives the iou *an iou*`
- `*a party* archives the iou proposal *an iou proposal*`
- `*a party* archives the iou transfer proposal *an iou transfer proposal*`
- `*a party* archives the iou sender *an iou sender*`
- `*a party* archives the non transitive *a non transitive*`
- `*a party* exercises transfer on *an iou* with new owner *a value* creating *a second iou*`
- `*a party* exercises propose transfer on *an iou* with new owner *a value* creating *an iou transfer proposal*`
- `*a party* exercises mutual transfer on *an iou* with new owner *a value* creating *a second iou*`
- `*a party* exercises accept on the iou proposal *an iou proposal* creating *an iou*`
- `*a party* exercises accept on the iou transfer proposal *an iou transfer proposal* creating *an iou*`
- `*a party* exercises send iou on *an iou sender* with iou cid *a value* creating *an iou*`
- `*a party* exercises try b on *a non transitive* with other *a value* creating *a second non transitive*`

