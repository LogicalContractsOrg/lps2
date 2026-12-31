# Migration ledger: coin_issuance

Source: a Daml project (Daml 3, Canton) — daml/CoinIssuance.daml, daml/Utilities.daml
Translator: the Daml translator
Date: 2026-12-31

## Summary

| Verdict | Source elements |
|---|---|
| encoded | 28 |
| approximated | 10 |
| residue | 1 |
| **total** | 39 |

Fidelity: 0 source test(s) translated to scenarios; not run.

A source element is **encoded** when a documented mapping rule translated it with its meaning unchanged, **approximated** when the mapping changes its meaning in a documented way (see the note), and **residue** when it was not translated: it is marked in the program (`% RESIDUE <id> BEGIN ... END`) for the LE Contract Assistant or a person.

## Source elements

| Source element | Kind | Verdict | Mapping | In the program | Note |
|---|---|---|---|---|---|
| template CoinMaster | template | encoded | template -> a fluent keyed by the contract id; create -> an action (initiates it) | coin_master |  |
| template CoinIssueProposal | template | encoded | template -> a fluent keyed by the contract id; create -> an action (initiates it) | coin_issue_proposal |  |
| template CoinIssueAgreement | template | encoded | template -> a fluent keyed by the contract id; create -> an action (initiates it) | coin_issue_agreement |  |
| template Coin | template | encoded | template -> a fluent keyed by the contract id; create -> an action (initiates it) | coin |  |
| template LockedCoin | template | encoded | template -> a fluent keyed by the contract id; create -> an action (initiates it) | locked_coin |  |
| template TransferProposal | template | encoded | template -> a fluent keyed by the contract id; create -> an action (initiates it) | transfer_proposal |  |
| signatory issuer of CoinMaster | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | CoinMaster |  |
| signatory coinAgreement.issuer of CoinIssueProposal | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | CoinIssueProposal |  |
| signatory issuer of CoinIssueAgreement | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | CoinIssueAgreement |  |
| signatory owner of CoinIssueAgreement | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | CoinIssueAgreement |  |
| signatory issuer of Coin | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | Coin |  |
| signatory owner of Coin | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | Coin |  |
| signatory coin.issuer of LockedCoin | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | LockedCoin |  |
| signatory coin.owner of LockedCoin | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | LockedCoin |  |
| signatory coin.owner of TransferProposal | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | TransferProposal |  |
| signatory coin.issuer of TransferProposal | signatory | encoded | signatory -> the submitter of a create must be it (an integrity constraint) | TransferProposal |  |
| observer coinAgreement.owner of CoinIssueProposal | observer | approximated | observer -> not in the twin: who sees a contract is Daml's privacy model, not its state | CoinIssueProposal |  |
| observer delegates of Coin | observer | approximated | observer -> not in the twin: who sees a contract is Daml's privacy model, not its state | Coin |  |
| observer locker of LockedCoin | observer | approximated | observer -> not in the twin: who sees a contract is Daml's privacy model, not its state | LockedCoin |  |
| observer newOwner of TransferProposal | observer | approximated | observer -> not in the twin: who sees a contract is Daml's privacy model, not its state | TransferProposal |  |
| nonconsuming choice CoinMaster.Invite | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | invite |  |
| consuming choice CoinIssueProposal.AcceptCoinProposal | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | accept_coin_proposal |  |
| nonconsuming choice CoinIssueAgreement.Issue | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | issue |  |
| consuming choice Coin.Transfer | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | transfer |  |
| consuming choice Coin.Lock | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | lock |  |
| consuming choice Coin.Disclose | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | disclose |  |
| consuming choice Coin.Archives | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | archives |  |
| consuming choice LockedCoin.Unlock | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | unlock |  |
| consuming choice TransferProposal.WithdrawProposal | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | withdraw_proposal |  |
| consuming choice TransferProposal.AcceptTransfer | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | accept_transfer |  |
| consuming choice TransferProposal.RejectTransfer | choice | encoded | choice -> an action of its controller: laws for its creates and archives, constraints for its controller, the active contract and its assertions | reject_transfer |  |
| consuming choice LockedCoin.Clawback | choice | residue | a choice outside the subset | locked_coin_clawback | the statement `getTime` is outside the subset (time, case, abort, a helper) |
| script fun(CoinIssuance,coinIssuance,[],app(var(script),[do([bind(list([var(issuer),var(owner),var(newOwner)]),app(var(makePartiesFrom),[list([str(Bank),str(Me),str(You)])])),expr(app(var(passTime),[app(var(days),[num(0)])])),bind(var(now),var(getTime)),bind(var(masterId),app(var(submit),[var(issuer),do([expr(app(var(createCmd),[rec(con(CoinMaster),[issuer-var(issuer)])]))])])),bind(var(coinAgmProp),app(var(submit),[var(issuer),do([expr(app(var(exerciseCmd),[var(masterId),rec(con(Invite),[owner-var(owner)])]))])])),bind(var(coinAgmId),app(var(submit),[var(owner),do([expr(app(var(exerciseCmd),[var(coinAgmProp),con(AcceptCoinProposal)]))])])),bind(var(coinId),app(var(submit),[var(issuer),do([expr(app(var(exerciseCmd),[var(coinAgmId),rec(con(Issue),[amount-num(100.0)])]))])])),bind(var(coinTransferPropId),app(var(submit),[var(owner),do([expr(app(var(exerciseCmd),[var(coinId),rec(con(Transfer),[newOwner-var(newOwner)])]))])])),bind(var(coinId),app(var(submit),[var(newOwner),do([expr(app(var(exerciseCmd),[var(coinTransferPropId),con(AcceptTransfer)]))])])),bind(var(lockedCoinId),app(var(submit),[var(newOwner),do([expr(app(var(exerciseCmd),[var(coinId),rec(con(Lock),[maturity-app(var(addRelTime),[var(now),app(var(days),[num(2)])]),locker-var(issuer)])]))])])),expr(app(var(submitMustFail),[var(newOwner),do([expr(app(var(exerciseCmd),[var(lockedCoinId),con(Clawback)]))])])),bind(var(unlockedCoin),app(var(submit),[var(issuer),do([expr(app(var(exerciseCmd),[var(lockedCoinId),con(Unlock)]))])])),expr(app(var(submit),[var(newOwner),do([expr(app(var(exerciseCmd),[var(unlockedCoin),rec(con(Transfer),[newOwner-var(owner)])]))])]))])])) | script | encoded | a Daml Script -> a scenario (its commands observed one per cycle) | fun(CoinIssuance,coinIssuance,[],app(var(script),[do([bind(list([var(issuer),var(owner),var(newOwner)]),app(var(makePartiesFrom),[list([str(Bank),str(Me),str(You)])])),expr(app(var(passTime),[app(var(days),[num(0)])])),bind(var(now),var(getTime)),bind(var(masterId),app(var(submit),[var(issuer),do([expr(app(var(createCmd),[rec(con(CoinMaster),[issuer-var(issuer)])]))])])),bind(var(coinAgmProp),app(var(submit),[var(issuer),do([expr(app(var(exerciseCmd),[var(masterId),rec(con(Invite),[owner-var(owner)])]))])])),bind(var(coinAgmId),app(var(submit),[var(owner),do([expr(app(var(exerciseCmd),[var(coinAgmProp),con(AcceptCoinProposal)]))])])),bind(var(coinId),app(var(submit),[var(issuer),do([expr(app(var(exerciseCmd),[var(coinAgmId),rec(con(Issue),[amount-num(100.0)])]))])])),bind(var(coinTransferPropId),app(var(submit),[var(owner),do([expr(app(var(exerciseCmd),[var(coinId),rec(con(Transfer),[newOwner-var(newOwner)])]))])])),bind(var(coinId),app(var(submit),[var(newOwner),do([expr(app(var(exerciseCmd),[var(coinTransferPropId),con(AcceptTransfer)]))])])),bind(var(lockedCoinId),app(var(submit),[var(newOwner),do([expr(app(var(exerciseCmd),[var(coinId),rec(con(Lock),[maturity-app(var(addRelTime),[var(now),app(var(days),[num(2)])]),locker-var(issuer)])]))])])),expr(app(var(submitMustFail),[var(newOwner),do([expr(app(var(exerciseCmd),[var(lockedCoinId),con(Clawback)]))])])),bind(var(unlockedCoin),app(var(submit),[var(issuer),do([expr(app(var(exerciseCmd),[var(lockedCoinId),con(Unlock)]))])])),expr(app(var(submit),[var(newOwner),do([expr(app(var(exerciseCmd),[var(unlockedCoin),rec(con(Transfer),[newOwner-var(owner)])]))])]))])])) |  |
| not observed (a query, an assertion, user management or time): passTime days 0 | script_statement | approximated | a statement with nothing to observe (a query, an assertion, user management, time) | coinIssuance |  |
| not observed (a query, an assertion, user management or time): getTime | script_statement | approximated | a statement with nothing to observe (a query, an assertion, user management, time) | coinIssuance |  |
| the script uses `addRelTime now days 2`, outside the subset: not observed | script_statement | approximated | a statement with nothing to observe (a query, an assertion, user management, time) | coinIssuance |  |
| the script uses `lockedCoinId`, outside the subset: not observed | script_statement | approximated | a statement with nothing to observe (a query, an assertion, user management, time) | coinIssuance |  |
| the script uses `lockedCoinId`, outside the subset: not observed | script_statement | approximated | a statement with nothing to observe (a query, an assertion, user management, time) | coinIssuance |  |
| the script uses `unlockedCoin`, outside the subset: not observed | script_statement | approximated | a statement with nothing to observe (a query, an assertion, user management, time) | coinIssuance |  |

## Residue

- **consuming choice LockedCoin.Clawback** (choice) — a choice outside the subset; in the program: locked_coin_clawback. the statement `getTime` is outside the subset (time, case, abort, a helper)

## Wording to review

25 sentence(s) have a place without a good name: it is called *a value* because the source's own name repeats a word of the sentence, or it still repeats one. The meaning is not affected; a better wording is a person's to give.

- `the coin agreement issuer of *a coin issue proposal* is *a party*`
- `the coin agreement owner of *a coin issue proposal* is *a party*`
- `the coin owner of *a locked coin* is *a party*`
- `the coin issuer of *a locked coin* is *a party*`
- `*a party* creates the coin master *a coin master* with issuer *a value*`
- `*a party* creates *a coin issue proposal* with coin agreement issuer *a coin agreement issuer* and coin agreement owner *a coin agreement owner*`
- `*a party* creates *a coin issue agreement* with issuer *an issuer* and owner *an owner*`
- `*a party* creates *a coin* with owner *an owner*, issuer *an issuer*, amount *an amount* and delegates party list *a delegates party list*`
- `*a party* creates *a locked coin* with coin owner *a coin owner*, coin issuer *a coin issuer*, coin amount *an amount*, coin delegates party list *a coin delegates party list*, maturity *a maturity* and locker *a locker*`
- `*a party* creates *a transfer proposal* with coin owner *a coin owner*, coin issuer *a coin issuer*, coin amount *an amount*, coin delegates party list *a coin delegates party list* and new owner *a new owner*`
- `*a party* archives the coin master *a coin master*`
- `*a party* archives the coin issue proposal *a coin issue proposal*`
- `*a party* archives the coin issue agreement *a coin issue agreement*`
- `*a party* archives the coin *a coin*`
- `*a party* archives the locked coin *a locked coin*`
- `*a party* archives the transfer proposal *a transfer proposal*`
- `*a party* exercises invite on the coin master *a coin master* with owner *a value* creating *a coin issue proposal*`
- `*a party* exercises accept coin proposal on the coin issue proposal *a coin issue proposal* creating *a coin issue agreement*`
- `*a party* exercises issue on the coin issue agreement *a coin issue agreement* with amount *an amount* creating *a coin*`
- `*a party* exercises transfer on the coin *a coin* with new owner *a value* creating *a transfer proposal*`
- `*a party* exercises lock on *a coin* with maturity *a maturity* and locker *a locker* creating *a locked coin*`
- `*a party* exercises disclose on *a coin* with p *a value* creating *a second coin*`
- `*a party* exercises withdraw proposal on *a transfer proposal* creating *a coin*`
- `*a party* exercises accept transfer on the transfer proposal *a transfer proposal* creating *a coin*`
- `*a party* exercises reject transfer on *a transfer proposal*`

