# Solidity and LPS

*Kind: migration guide · Audience: Solidity developers · Status: current (checked 2026-12-08)*

This guide is for developers who write Solidity and want to run, question or
test a contract as a program of LPS, the Logic Production System. You open a
`.sol` file (Solidity 0.8) and get its *twin*: the same contract rewritten in
Logical English for LPS, with one causal law for each storage write and one
integrity constraint for each way a call can revert. LPS2 runs the twin against a
sequence of calls, shows the state after each call, and explains why a call was
refused. In the other direction, **Misc ▸ Deploy as Solidity…** writes an LPS
program as a contract that you can deploy in Remix. External calls, assembly,
structs, storage arrays and most loops are not translated; see
[What is not translated](#what-is-not-translated).

## Contents

- [At a glance](#at-a-glance)
- [A small example](#a-small-example)
- [Try it](#try-it)
- [How Solidity maps to Logical English for LPS](#how-solidity-maps-to-logical-english-for-lps)
- [Differences in meaning](#differences-in-meaning)
- [What is not translated](#what-is-not-translated)
- [Back to Solidity](#back-to-solidity)
- [How the translation was checked](#how-the-translation-was-checked)
- [The published twins](#the-published-twins)
- [See also](#see-also)

## At a glance

| | |
|---|---|
| Reads | `.sol` source, Solidity 0.8, or a `.zip` of a source tree; OpenZeppelin 5 imports are resolved. The most derived concrete contract is translated |
| Writes | A `.le` document in Logical English for LPS, and a ledger (`<name>.ledger.md`) that lists each state variable and function with its verdict. Back: a Solidity 0.8 contract (**Misc ▸ Deploy as Solidity…**, or `./lps solidity FILE`) |
| Needs | Logical English 2 (LE2) installed beside LPS2, as on the hosted service: the translator into LPS is LE2's. The compiler, solc 0.8.26 (solc-js), comes with it. The way back needs only LPS2; measuring its gas needs solc and an EVM for Node |
| Checked against | The Ethereum main network (822 USDC calls replayed); the expected final states of seven twins; for the way back, solc and an in-process EVM (`@ethereumjs/vm` 10.1.3) |
| Result | 849 of 849 values agree with the main network; 25 of 25 expected values reached; 5 twins written back run to the same state on the EVM as in LPS2 (all re-run on 8 December 2026) |
| Twins | `examples/migration/solidity/` in LPS2: seven twins and two replays |
| Licence of the twins | Each twin keeps its source's licence notice: MIT for the OpenZeppelin twins and for the contracts written for the folder, Apache-2.0 and MIT for the FiatToken subset |

The translator into LPS is in LE2's repository, `migration/solidity/`; the
writer back to Solidity is part of LPS2, `src/syntax/lps_solidity.pl`. Both are
open source under the Apache License 2.0. Developer detail (the files, how to run
the tests, the history) is in the translator's
[README](https://github.com/LogicalContractsOrg/LogicalEnglish2/blob/main/migration/solidity/README.md).
The words *twin*, *ledger*, *residue block* and the three verdicts are defined in
[the ideas you will meet](index.md#the-ideas-you-will-meet).

## A small example

`Vault.sol` is a collateral vault of 32 lines. Anyone can deposit collateral, and
`borrow` reads a price from an external feed and reverts when the debt would be
more than half the collateral's value:

<!-- from: examples/migration/solidity/vault/sources/Vault.sol -->
```solidity
// SPDX-License-Identifier: MIT
// A small collateral vault that reads a price feed.
// The translator translates deposit. It leaves borrow, which calls the feed
// (an external contract), as residue; the residue is filled in by hand in
// lps2/examples/migration/solidity/vault/vault_oracle.le.
pragma solidity ^0.8.20;

interface IPriceFeed {
    function latestPrice() external view returns (uint256);
}

contract Vault {
    IPriceFeed public feed;
    mapping(address account => uint256) public collateral;
    mapping(address account => uint256) public debt;

    error Undercollateralised(address account);

    constructor(IPriceFeed feed_) { feed = feed_; }

    function deposit(uint256 amount) external {
        collateral[msg.sender] += amount;
    }

    function borrow(uint256 amount) external {
        uint256 price = feed.latestPrice();
        if (collateral[msg.sender] * price < 2 * (debt[msg.sender] + amount)) {
            revert Undercollateralised(msg.sender);
        }
        debt[msg.sender] += amount;
    }
}
```

This is the twin that the translator wrote, as published, with its header
omitted (lines 1 to 17: where the files are, and the disclaimer that every twin
carries). The scenario at the end was added for the published example; a
contract that you open yourself has no scenario (see [Try it](#try-it)).

<!-- from: examples/migration/solidity/vault/vault.le lines 19-71 -->
```
the target language is: lps.

the maximum time is 4.

the actions are:
    *a caller* calls deposit with amount *an amount*; known as call_deposit.
    *a caller* calls borrow with amount *an amount*; known as call_borrow.

the fluents are:
    the feed of the contract is *an account*; known as feed; the zero address by default.
    the collateral of *an account* is *an amount*; known as collateral; 0 by default.
    the debt of *an account* is *an amount*; known as debt; 0 by default.

the constants are:
    the largest amount is 115792089237316195423570985008687907853269984665640564039457584007913129639935.

the knowledge base vault includes:

% deposit
% reverts: Panic 0x11 (arithmetic overflow or underflow)
it must not be true that
    a caller calls deposit with amount an amount
    and the collateral of the caller is a second amount
    and second amount + amount > the largest amount.

when a caller calls deposit with amount an amount
then the collateral of the caller that is a second amount becomes second amount + amount.

% borrow
% RESIDUE Vault_borrow BEGIN: paths of borrow through external_call
% TODO: translate the fragment below by hand, or with the Contract Assistant (residue mode); it was not translated automatically
%   source: function borrow, src 769:270:0
% The other paths of this function are translated below; these are for the assistant (residue mode) or a person.
%   solidity:
%   | function borrow(uint256 amount) external {
%   |         uint256 price = feed.latestPrice();
%   |         if (collateral[msg.sender] * price < 2 * (debt[msg.sender] + amount)) {
%   |             revert Undercollateralised(msg.sender);
%   |         }
%   |         debt[msg.sender] += amount;
%   |     }
% RESIDUE Vault_borrow END

% The final state of the scenario below: what the EVM gives for the same calls, and what the twin's run
% under LPS2 reaches (checked by the translator's tests; the calls the scenario marks
% as reverted leave no trace):
%   - the collateral of alice is 150
% Run it: Misc > Run in LPS in the Logical English editor, or open it in the LPS2 IDE.
% Who may do what, as queries: the legal view (Misc > Legal View of This LPS Program in the Logical English editor, View > Legal view in the LPS2 IDE).
scenario one is:
    alice calls deposit with amount 100 from 1 to 2.
    alice calls deposit with amount 50 from 2 to 3.
```

Read the twin from the declarations down:

- Each state variable became a *fluent*, a fact whose value can change from one
  call to the next. The two mappings are fluents with one argument for the key,
  declared `0 by default`, so that an account nobody has written to reads as 0, as
  it does in storage. The `feed` address is a fluent that is
  `the zero address by default`.
- Each external function became an *action*, written as a sentence whose first
  argument is `msg.sender`. The words *calls deposit with amount* come from the
  identifiers, because `Vault` is not one of the contracts whose wording was
  reviewed by hand; the ledger flags them "to review". The `known as` name is the
  name LPS2 uses internally, and you can reword the sentence without changing it.
- `deposit` has one way to succeed and one way to revert. The success path became
  a *causal law*, a `when … then …` sentence that says what the call changes. The
  revert path is the checked `+=`, which reverts with `Panic(0x11)` on overflow;
  it became an *integrity constraint*, an `it must not be true that …` sentence,
  with the revert reason in the comment above it.
- `borrow` calls another contract, so the translator kept it as a residue block:
  a comment that holds the function's source word for word. The action
  `call_borrow` is still declared, but no law or constraint governs it.

The fluents, actions, causal laws and constraints are the ideas of LPS; each is
defined in the [glossary](../reference/glossary.md), and
[Logical English for LPS](../reference/le-for-lps.md) is the reference for the
sentences.

### One run, compared with the EVM

The scenario is two deposits by `alice`. Each call takes one cycle of the LPS
engine: `from 1 to 2` is the first, `from 2 to 3` the second. This is the run on
the command line (`./lps run examples/migration/solidity/vault/vault.le`, with
LPS2's warnings about the three templates that the residue leaves unused
omitted):

```
events/2         [call_deposit(alice,100)]
fluents/2        [collateral(alice,100)]
events/3         [call_deposit(alice,50)]
fluents/3        [collateral(alice,150)]
fluents/4        [collateral(alice,150)]

success (success)
```

Each `events/N` line is a call that the engine accepted, and the `fluents/N`
line under it is the state after that call. Only stored entries are listed: the
debt of `alice` is 0 by default and was never written. The same two calls sent to
`Vault.sol` itself, compiled with solc 0.8.26 and deployed on an in-process EVM
(`@ethereumjs/vm` 10.1.3, Cancun) on 8 December 2026, give the same state:

| Call (from `alice`) | LPS2: `collateral`, `debt` | EVM: `collateral(alice)`, `debt(alice)` |
|---|---|---|
| `deposit(100)` | 100, 0 | 100, 0 |
| `deposit(50)` | 150, 0 | 150, 0 |

LPS2 also explains each value. Asked why the collateral of `alice` is 150 after
the second call, it names the call and the law, with its line in the twin:

```
$ ./lps explain examples/migration/solidity/vault/vault.le --ask "why(holds(collateral(alice,150)),3)"
[holds]
collateral(alice,150) holds at cycle 3
  set at cycle 2 and has persisted since — by happens(call_deposit(alice,50),2,3)
    updated causal law at src(examples/migration/solidity/vault/vault.le,44,0,le) — updated(happens(call_deposit(A,B),C,D),collateral(A,E),E-F,[F is E+B])
```

The command line answers in LPS2's internal form, which uses the `known as`
names (`collateral`, `call_deposit`) and the law as the engine holds it, in which
the old collateral `E` plus the amount `B` gives the new value `F`. In the editor you ask the same question by
right-clicking the bar of the fluent on the **Timeline**, and the line of the law
is a link into the program. A run
that includes `borrow` shows what the residue costs you: see
[What is not translated](#what-is-not-translated).

## Try it

On the hosted service the translators are available to every signed-in visitor
(see [the sign-in](index.md#the-ideas-you-will-meet)). On your own installation,
start LPS2 with LE2 beside it ([Logical English](../guide/ide.md#logical-english)
in the guide to the editor); without LE2, a `.sol` file opens as plain text.

To run the published example:

1. Open <https://lps2.logicalcontracts.com/ide?example=migration/solidity/vault/vault.le>,
   or select **File ▸ Open example from server…** and open *solidity twin: vault*.
2. Click **Run**, then open the **Timeline**. The lanes show the collateral of
   `alice` after each call.
3. Right-click a bar of the lane and read the explanation.
4. Select **View ▸ The original this was converted from** to see `Vault.sol`.

On the command line of your own installation, with LE2 checked out beside LPS2,
the same run is
`LPS_LE2_LIB=<your LE2 checkout> ./lps run examples/migration/solidity/vault/vault.le`.

To translate a contract of your own:

1. Select **File ▸ Open…** and select a `.sol` file, or a `.zip` of your sources.
2. Read the comment at the top of the document that opens. It counts the elements
   encoded, approximated and kept as residue, and names the constructor
   parameters that became named constants.
3. Write a scenario before the end of the document. The last comment lists each
   action's sentence in the form a scenario needs, for example
   `*a caller* calls deposit with amount *an amount* at 1.`. Each call needs its
   time (`at 1`, or `from 1 to 2`).
4. Click **Run**. A call that the contract would revert is crossed out on the
   **Timeline**; right-click it and ask **why not** to see the constraint, its
   line, and the values it was checked with.

When you open `Vault.sol` yourself the document is named `vault.le`. It differs
from the published twin in three ways: it has no scenario, its header says that
it was translated when it was opened, and it has
`initially the feed of the contract is the feed.`, because the constructor is run
with its parameter `feed_` as the named constant *the feed* rather than an
invented address.

To compare a run with the EVM yourself, deploy the contract in
[Remix](https://app.remix.live/) with a feed that you can set, such as this one,
and make the same calls from one account:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract FixedFeed {
    uint256 public latestPrice;
    constructor(uint256 p) { latestPrice = p; }
    function report(uint256 p) external { latestPrice = p; }
}
```

**View ▸ Legal view: who may do what (Logical English)** turns the twin into a
timeless Logical English program with one rule for each action (who may make the
call now: none of its constraints applies) and one effect rule for each causal
law. The legal view opens in a tab of its own, and the Logical English editor
answers its questions: whether a caller may make a call in a given state, what
the call changes, and what would have to change for a refused call to be
allowed.

## How Solidity maps to Logical English for LPS

The translator follows every path through each public or external function that
changes state, with modifiers, internal calls, `super` and overrides inlined. A
path that ends in a revert becomes an integrity constraint. A path that succeeds
becomes one causal law for each storage write, each law carrying the conditions of
its path. Paths whose conditions contradict each other are dropped.

| Solidity | Logical English for LPS | Note |
|---|---|---|
| `uint256 x` | `the total supply is *an amount*; known as total_supply; 0 by default.` | The default is the zero of the type |
| `mapping(address => uint256)`, nested mappings | `the balance of *an account* is *an amount*; known as balance; 0 by default.` | One argument for each key |
| `bool`, `mapping(address => bool)` | A fact that is started and stopped: `*an account* is on the blacklist` | |
| `address`, `string`, a contract-typed variable | A fluent that holds one value; an address is `the zero address by default` | A new value ends the old one |
| `constant`, `type(uint256).max` | A named constant: `the unlimited allowance is 1157…935.` | |
| Constructor | `initially` facts | Its parameters become named constants (`the initial owner`) |
| Public or external function | An action whose first argument is `msg.sender`: `*a sender* transfers *an amount* to *a recipient*; known as transfer.` | Reviewed wording for the OpenZeppelin and FiatToken functions; `*a caller* calls f with …` otherwise |
| `require`, `revert E()`, a modifier's check, a checked `+ - *` that can overflow, a `/ %` by a value that can be zero | An integrity constraint headed by `% reverts: E` (or `Panic 0x11`, `Panic 0x12`) | See below |
| A storage write on a success path | A causal law: `when … then the balance of the recipient that is a second amount becomes second amount + amount.` | `+=` and `-=` become relative updates |
| `if … else` where both branches succeed | The branch condition on the laws of each branch | |
| `x / y`, `x % y` | `x // y`, `x mod y` | Integer division |
| A loop over one array parameter, by one of the known patterns | A law or a constraint over the elements of a list | See below |
| `unchecked { … }` | No constraint | One ledger row for each block |
| `emit E(…)` | Nothing of its own: the action records the call | Approximated in the ledger |
| `view` and `pure` functions | Nothing of their own: read the fluents | |
| A contract that inherits a reviewed OpenZeppelin model | `the knowledge base my token extends erc20, pausable.` | The twins of the bases are copied beside it |
| External calls, `delegatecall`, assembly, `try`/`catch`, structs, storage arrays, other loops | A residue block with the function's source | The other paths of the function are still translated |

### A revert is a refused call

LPS2 checks every integrity constraint against the whole call before any causal
law takes effect, so a call that breaks one has no effect on the state, as a
revert leaves the contract's storage unchanged. The successful calls take effect whole, because every law
of a path carries all of that path's conditions. Guards that passed are not
written into the laws: each guard's failure is its own constraint, and together
the constraints exclude exactly the reverting calls. For example, the
OpenZeppelin `_transfer` becomes two constraints and two laws:

<!-- from: examples/migration/solidity/erc20/erc20.le lines 42-58 -->
```
% transfer
% reverts: ERC20InvalidReceiver
it must not be true that
    a sender transfers an amount to a recipient
    and the recipient is equal to the zero address.

% reverts: ERC20InsufficientBalance
it must not be true that
    a sender transfers an amount to a recipient
    and the balance of the sender is a second amount
    and the second amount < the amount.

when a sender transfers an amount to a recipient
then the balance of the sender that is a second amount becomes second amount - amount.

when a sender transfers an amount to a recipient
then the balance of the recipient that is a second amount becomes second amount + amount.
```

A branch in the function multiplies the paths. `transferFrom` with an allowance
of `type(uint256).max` skips the allowance update, so the twin has one set of
constraints for an unlimited allowance and one for any other allowance.

### Mappings and the zero default

An LPS fluent, unlike a mapping, has no value for a key nobody has written. The
declaration `0 by default` gives it one: an absent entry reads as 0, and an update
of it reads 0 as the old value. Without the default, a transfer to an account with
no stored balance would debit the sender and credit nobody. See
[`; 0 by default`](../reference/le-for-lps.md#-0-by-default).

### Writes in one call

The laws of one call read the state before the call, then apply the writes in
order: what one update writes, the next update of the same entry reads. Two
updates of one entry therefore compose as two storage writes do, and a transfer
to yourself leaves the balance unchanged, as on the EVM.

### Checked and unchecked arithmetic

Under `pragma ^0.8`, each checked `+ - *` that can overflow on its path becomes a
`Panic 0x11` constraint against the named constant *the largest amount*
(2^256 − 1), and each `/ %` whose divisor can be zero becomes a `Panic 0x12`
constraint. The translator solves the path's conditions as linear inequalities
and leaves out a Panic path that the function has already excluded: after
`require(fromBalance >= value)`, `fromBalance - value` cannot underflow, so the
OpenZeppelin twins have no Panic constraint on it. Circle's FiatToken, which
checks less, gets four.

Inside `unchecked { … }` Solidity does not check, and the arithmetic wraps
modulo 2^256, so there is no constraint. The ledger has one row for each such block:

| What the block's context says | The twin | Verdict |
|---|---|---|
| The path itself excludes the wrap | The plain arithmetic | encoded |
| A comment states the invariant (OpenZeppelin's do) | The plain arithmetic, with `unchecked at …: assumes <the comment>` | approximated |
| Nothing | The wrap itself, `mod 2^256` | encoded, with a note that the contract did not explain it |

### Loops over an array parameter

A `for` loop over one array parameter is translated when it matches one of three
patterns: a `+=` or `-=` keyed by the element (one law for each key in the list,
counted as often as it occurs), a sum into a local variable, or a `require` inside
the loop (a constraint that some element fails it). `xs.length` becomes a count.
A loop that depends on its order (a branch or a `break` in it), two arrays read
with one index, and a loop over a storage array are kept as residue. The
`airdrop` twin has examples of each.

## Differences in meaning

- **Events.** An `emit` has no LPS event of its own; the action is the record of
  the call. The ledger marks events as approximated.
- **Gas.** The twin has no gas. A loop has no gas limit, and nothing is refused
  for running out of gas.
- **Integers.** Whole numbers in LPS have no maximum. The twin refuses an overflow
  only where the translator wrote a `Panic` constraint.
- **Absence.** With `0 by default`, `it is not the case that the balance of bob is
  a thing` is never true, because every account has a balance, 0 at least. A sum
  or a count over a fluent with a default reads only the stored entries.
- **Constructor parameters.** *The initial owner* is a name of its own, not an
  address. For a call by the owner to pass the owner check, the scenario must use
  that name as the caller, or you replace the name in the `initially` fact with
  the account that your scenario uses.
- **Wording.** Outside the reviewed OpenZeppelin and FiatToken functions, the
  sentences are made from identifiers (`*a caller* calls credit with who
  *an account* with amount *an amount*`). The ledger flags them for review; you
  can reword a template safely, because its `known as` name ties it to the
  program.

## What is not translated

| In the source | What you see in the twin | What to do |
|---|---|---|
| A call to another contract (a price feed, a token `transfer`), `delegatecall` and proxies | A residue block, `% RESIDUE <id> BEGIN … END`, with a `% TODO` line and the function's source | Translate it by hand, as `vault/vault_oracle.le` does below |
| Assembly, `try`/`catch`, structs, storage arrays | The same | The same |
| A loop that is not one of the known patterns | The same | The same |
| Solidity 0.4 to 0.7, or a source that does not compile | A `% TODO` comment with the compiler's errors and the source | Port the source to 0.8 |
| Every contract but the most derived concrete one | Nothing of its own: its code is inlined into the translated contract, or written as `extends` for a reviewed model | |

A residue block is a comment, so the twin runs as if the path it holds did not
exist. For `Vault`, this means that `borrow` is accepted and changes nothing.
Replace the second deposit of the scenario with
`alice calls borrow with amount 90 from 2 to 3.`, and the run ends with
`collateral(alice,100)` and no debt, where the EVM, with the feed at a price of 2,
gives a debt of 90.

`vault/vault_oracle.le` fills the residue by hand. It extends the twin, reads the
price feed as an *event* that the environment reports (an event that comes from
outside the program, not an action that someone calls), keeps the reported price
in a fluent, and writes `borrow` as an ordinary constraint and law:

<!-- from: examples/migration/solidity/vault/vault_oracle.le lines 22-62 -->
```
the target language is: lps.

the maximum time is 8.

the knowledge base vault with a price feed extends vault.

the events are:
    the price feed reports *an amount*; known as price_reported.

the fluents are:
    the price reported by the feed is *an amount*; known as feed_price.

the knowledge base vault with a price feed includes:

initially the price reported by the feed is 2.

% the environment: each report replaces the price
when the price feed reports an amount
then the price reported by the feed that is a number becomes the amount.

% borrow — the residue, by the convention: `feed.latestPrice()` is the fluent
% `the price reported by the feed`, read at the call's start. The collateral
% and the debt are 0 by default (vault.le), as the contract's mappings are.
% reverts: Undercollateralised
it must not be true that
    a caller calls borrow with amount an amount
    and the price reported by the feed is a price
    and the collateral of the caller is a collateral
    and the debt of the caller is a debt
    and collateral * price < 2 * (debt + amount).

when a caller calls borrow with amount an amount
then the debt of the caller that is a second amount becomes second amount + amount.

scenario one is:
    alice calls deposit with amount 100 at 1.
    alice calls borrow with amount 90 at 2.
    alice calls borrow with amount 150 at 3.
    the price feed reports 1 at 4.
    alice calls deposit with amount 200 at 5.
    alice calls borrow with amount 60 at 6.
```

Its run in LPS2 and the same calls on `Vault.sol` with the `FixedFeed` above
(EVM as in the small example, 8 December 2026) agree call by call:

| Call | LPS2 | EVM | `collateral`, `debt` of alice after the call (both) |
|---|---|---|---|
| alice: `deposit(100)` | accepted | succeeds | 100, 0 |
| alice: `borrow(90)` at price 2 | accepted | succeeds | 100, 90 |
| alice: `borrow(150)` | refused by the constraint | reverts `Undercollateralised` | 100, 90 |
| feed: `report(1)` | event of the environment | succeeds | 100, 90 |
| alice: `deposit(200)` | accepted | succeeds | 300, 90 |
| alice: `borrow(60)` at price 1 | accepted | succeeds | 300, 150 |

`vault_oracle.le` is written by hand, and it has no `Panic` constraints: an
overflow of `collateral * price` or of `debt + amount`, which reverts in
`borrow`, is accepted by the twin.
## Back to Solidity

**Misc ▸ Deploy as Solidity…** writes the program in the editor, an `.lps` program
or a Logical English document for LPS, as one Solidity contract. To deploy it:

1. Open or write the program.
2. Select **Misc ▸ Deploy as Solidity…**.
3. Read the notes under the contract, then click **Copy source**, or click
   **Open in Remix IDE ↗**, which opens the contract, already compiled, in a new
   Remix workspace.
4. In Remix, select **Deploy & run ▸ Remix VM** and deploy.
5. Make the calls that the `@custom:scenario` comment at the top of the contract
   lists, from the Remix accounts that you give the constructor.

From the shell, `./lps solidity FILE` writes the contract to standard output, or
the reasons for refusing it to standard error with exit status 1; `--json` adds
the Remix address.

The writer reverses the mapping above:

| LPS | Solidity |
|---|---|
| A fluent with no arguments | `bool` |
| A fluent that holds one value for each key, with a zero default | `mapping(K… => V) public f` |
| The same, with no default | The mapping, and `mapping(K… => bool) public hasF` beside it |
| Any other fluent | A set: `mapping(A… => bool)` |
| An action `a(Caller, P…)` | `function a(P…) external`; the caller is `msg.sender`; addresses first, then values |
| An integrity constraint on one action | `if (…) revert("reason")` before the writes, or after them if it reads the state after the call |
| A constraint that names no action | An invariant checked after each call |
| Causal laws | Storage writes, in LPS order: endings, then beginnings, then updates |
| A named constant | A `constant` |
| `initially` | The constructor, with one `address` parameter for each account that the program names |
| The scenario | The `@custom:scenario` comment |

A whole number is `uint256`, or `int256` where a negative number occurs; text is
`string`; the caller's position and the zero address are `address`; any other
name is `bytes32`.

The export writes nothing, and lists each problem with its code and its line,
when the program has something a contract cannot do:

| Code | What it is |
|---|---|
| `reactive_rule` | A reactive rule (`if … then …`): a contract does nothing on its own, it only answers calls |
| `intensional_fluent`, `composite_event` | A fluent or an event defined by a rule |
| `planning` | A program that plans |
| `environment_event` | An event that the environment reports: write it as an action of whoever reports it |
| `concurrency` | A constraint over two actions at the same time |
| `timed_constraint`, `mixed_constraint`, `timed_law` | A constraint or law that reads a state other than just before or just after the call (a constraint that reads both: write it as two) |
| `timeless_rule`, `prolog` | A timeless rule, or Prolog in the program (lists, `member`, `sum_list`): only timeless facts are written, as lookups |
| `non_integer` | A fraction: write `//` |
| `enumeration` | A condition that would need to search a mapping |
| `two_values`, `update_positions` | A fluent that can hold two values for one key |
| `mixed_types` | A position that holds both numbers and names |
| `default_not_zero` | A default that is not the zero of its type, such as `; 100 by default` |

So `airdrop.le` (lists) and `vault_oracle.le` (an event of the environment) are
refused. A residue block is a comment, so it is in neither the program nor the
contract, and a note says so.

The contract is a contract of the program, not of a standard. Functions take the
action's `known as` name in camel case: the vault twin's `deposit` comes back as
`callDeposit(uint256)`, with another selector than the original's, and its
`borrow` (the residue) as a function that only emits an event. Getters are named
after the fluents (`balance`, not `balanceOf`), events after the actions, and a
revert carries its reason as a string, not a custom error. Where the program's
names are the standard's, the selectors agree: `transfer(address,uint256)` keeps
the ERC-20 selector. Check the interface before you give the contract to a wallet
or a block explorer.

Under `pragma ^0.8` the contract reverts on an overflow that the program, with
unbounded integers, accepts. The export reports each such `+` or `*` as an
`unbounded_arithmetic` note with the sentence that would close the gap, using
*the largest whole number*; it does not edit your program. Once you add the
sentence, the program refuses what the chain would. (The note also appears for
the translator's own `Panic 0x11` constraints, which use the constant
*the largest amount* instead: for a twin, the note is already answered.)

`./lps solidity FILE --cost` compiles the contract and replays the scenario on an
in-process EVM, then reports the deployed and creation code sizes against EIP-170
(24,576 bytes) and EIP-3860 (49,152 bytes), refusing a contract above either; the
deployment gas; and for each call the execution gas, the intrinsic and calldata
gas (EIP-2028), and whether it reverted. `--fork NAME` (default `cancun`) and
`--optimizer-runs N` change every figure, and the report names both. The figures
hold for that fork and the scenario's state, and the calldata figure does not
include the EIP-7623 floor of Prague. A program can state a budget, such as
`it must not be true that the gas of transfer is an amount and the amount > 60000.`
(see [Budgets](../reference/le-for-lps.md#310-budgets-and-the-size-of-a-whole-number));
the export then measures without `--cost`, refuses a contract that breaks a
budget, and warns within 20% of it. For the ERC-20 twin:

```
info: code_size: the deployed bytecode: 2759 bytes of the EIP-170 limit of 24576 (11.2%).
info: cost_deploy: deployment: 686243 gas of execution, 74576 intrinsic and calldata, 760819 in all.
info: cost_call: alice: transfer(bob, 300): 27986 gas of execution, 21584 intrinsic and calldata, 49570 in all.
info: cost_call: bob: transfer(carol, 500): 699 gas of execution, 21584 intrinsic and calldata, 22283 in all — it reverted, and on chain the intrinsic is paid anyway.
```

The measurement needs solc and `@ethereumjs/vm` installed for LPS2; the README
says where.

Two warnings before you deploy anywhere but a test chain. The contract is not
audited: the export checks it against the program's scenario on an EVM, and
nobody has reviewed it for reentrancy, access control beyond the program's
constraints, or upgrades. And it starts with
`// SPDX-License-Identifier: UNLICENSED`; choose a licence before you publish the
source.

## How the translation was checked

| Check | Against | What was compared | Result | When |
|---|---|---|---|---|
| Replay of USDC (`replay/usdc_window_12.le`) | Ethereum main network, blocks 25968820 to 25968831, read from a public node | The FiatToken twin bound to the chain's state at block 25968819, with each of the 822 Transfer, Mint and Burn logs of the window replayed as a call (810 transfers, 10 mints, 2 burns); then the total supply and the balance of each of the 848 accounts the logs touch | 849 of 849 values agree with the chain; no call refused | Data of 13 September 2026 (`usdc_window_12.results.md`) |
| A shorter replay (`replay/usdc_window.le`) | Blocks 25968821 to 25968823 | 201 logged calls; 215 values | 215 of 215 agree | 13 September 2026 |
| Expected final states | The Solidity semantics of each contract, worked out by hand | 25 expected values in the scenarios of the seven twins, and, call by call, that the twin refuses exactly the calls marked as reverting | 25 of 25 reached; every marked call refused, every other accepted (the translator's 48 tests, SWI-Prolog 10.1.12, all passed) | 8 December 2026 |
| `Vault.sol` on an EVM | solc 0.8.26 and `@ethereumjs/vm` 10.1.3 | The two runs of this guide | Same state after every call | 8 December 2026 |
| The way back (LPS2's `tools/solidity_test.pl`) | solc 0.8.26 and `@ethereumjs/vm` 10.1.3 | Five twins written back (ERC-20, Ownable, Pausable, MyToken, FiatToken): each compiles with no warning, and its scenario replayed as calls leaves the contract in LPS2's final state | 170 values agree; 39 checks of the gate passed, among them the refusals and the cost figures | 8 December 2026 |

The expected states in the scenarios were not obtained by running the original
contracts on an EVM: they were worked out by hand from the source, and they are
listed in the translator's catalogue. The headers of the twins say "what the EVM
gives", meaning the result the Solidity semantics gives. The checks that ran on a
machine are the replay against the main network, the way back on an EVM, and,
for `Vault` alone, the runs in this guide. The replay has a negative control: the
same 201 calls against a twin whose fluents have no default agree on only 165 of
215 values.

The replay approximates two things. A Transfer made by `transferFrom` is replayed
as a `transfer` by the owner of the funds, which moves the same balances but not
the allowance; Approval logs are not replayed. USDC's implementation at the
replayed block is FiatTokenV2_2, compiled with solc 0.6.12; the twin is of
`FiatTokenSubset.sol`, a port to 0.8 of the FiatTokenV1 logic that V2_2 keeps for
transfer, mint and burn.

## The published twins

The twins are in LPS2's `examples/migration/solidity/`; **File ▸ Open example
from server…** lists them as *solidity twin: …*. Each folder holds the twin, its
ledger, and the contract it came from in `sources/`.

| Folder | Source | What it shows |
|---|---|---|
| `erc20/` | OpenZeppelin 5.0.2 `ERC20` with an initial mint | A transfer beyond the balance and a `transferFrom` beyond the allowance refused; a transfer to yourself unchanged. Written back by the export |
| `ownable/`, `pausable/` | OpenZeppelin `Ownable`, `Pausable` | `pausable` extends `ownable` |
| `mytoken/` | A token like the OpenZeppelin Contracts Wizard's (ERC-20, Ownable, Pausable; the owner mints) | `the knowledge base my token extends erc20, pausable.` |
| `fiat_token/` | Circle's FiatTokenV1 logic: minters with allowances, a blacklist, a pause | Four `Panic 0x11` constraints |
| `airdrop/` | Batch calls written for the folder | The loop patterns, and an order-dependent loop kept as residue; refused by the export |
| `vault/` | `Vault.sol`, written for the folder | This guide's example: `vault.le`, `vault_oracle.le`, and `vault_view.le`, a legal view in which the price is a question to the user |
| `replay/` | USDC on the main network | The two replays, their chain data (`.json`) and results (`.results.md`) |

OpenZeppelin Contracts is under the MIT licence, whose text is in the folder
(`LICENSE-OpenZeppelin.txt`). `FiatTokenSubset.sol` is a changed copy of parts of
Circle's `stablecoin-evm`, under Apache-2.0 and MIT; its first comment lists the
licences and the changes. The other contracts were written for the folder and are
offered under MIT. OpenZeppelin, Circle and the Solidity team took no part in
this work and did not review it.

## See also

- [Other systems and LPS](index.md) and [the Migration Gallery](gallery.md)
- [Daml and LPS](daml.md), [Drools and LPS](drools.md)
- [Logical English for LPS](../reference/le-for-lps.md):
  [`extends`](../reference/le-for-lps.md#11-extends--a-knowledge-base-built-on-others),
  [`; 0 by default`](../reference/le-for-lps.md#-0-by-default),
  [`the constants are:`](../reference/le-for-lps.md#the-constants-are),
  [integrity constraints](../reference/le-for-lps.md#37-it-must-not-be-true-that---integrity-constraints);
  the [glossary](../reference/glossary.md)
- [Using the editor: the menus](../guide/ide.md#the-menus) and
  [Asking why](../guide/ide.md#asking-why)
- [Solidity documentation](https://docs.soliditylang.org/en/latest/),
  [Remix IDE](https://remix-ide.readthedocs.io/en/latest/),
  [OpenZeppelin Contracts 5.x](https://docs.openzeppelin.com/contracts/5.x/),
  [Circle's stablecoin-evm](https://github.com/circlefin/stablecoin-evm)
