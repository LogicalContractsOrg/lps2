# Solidity and LPS

*Kind: migration guide · Audience: Solidity developers · Status: current (checked 2026-12-08)*

This guide is for developers who write Solidity and want to run, question or
test a contract as a program of LPS, the Logic Production System. You open a
`.sol` file (Solidity 0.8) and get its *twin*: the contract rewritten in Logical
English for LPS, with one causal law for each storage write and one integrity
constraint for each way a call can revert. LPS2 runs the twin against a sequence
of calls, shows the state after each call, and explains why a call was refused.
In the other direction, **Misc ▸ Deploy as Solidity…** writes an LPS program as a
contract that you can deploy in Remix. The translator reads a subset of Solidity:
uint256 arithmetic, mappings, `require`/`revert`, modifiers and inheritance.
External calls, `msg.value`, block globals, `receive`/`fallback`, structs,
storage arrays and most loops are not translated, and integer types other than
`uint256` are read as `uint256`; see
[What is not translated](#what-is-not-translated) and
[Differences in meaning](#differences-in-meaning).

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
| Writes | A `.le` document in Logical English for LPS, and a ledger (`<name>.ledger.md`). Back: a Solidity 0.8 contract (**Misc ▸ Deploy as Solidity…**, or `./lps solidity FILE`) |
| Needs | Logical English 2 (LE2) installed beside LPS2, as on the hosted service: the translator into LPS is LE2's, and it brings solc-js 0.8.26. The way back needs only LPS2; its gas figures need solc and `@ethereumjs/vm` 10 for Node |
| Checked against | Seven small contracts, against final states worked out by hand from the Solidity source; one of them, `Vault.sol`, also run on an EVM. Circle's FiatToken V1 logic (a port to 0.8, not the deployed V2_2), replayed on 822 successful USDC calls from mainnet. The way back: five twins written back and run on an in-process EVM |
| Result | All expected values reached; all 849 balances and the total supply of the replay agree with mainnet; the five contracts written back end in LPS2's state (8 December 2026; what each check does not show is under [How the translation was checked](#how-the-translation-was-checked)) |
| Twins | `examples/migration/solidity/` in LPS2: seven twins and two replays |
| Licence of the twins | Each keeps its source's licence notice: MIT for the OpenZeppelin twins and the contracts written for the folder, Apache-2.0 and MIT for the FiatToken subset |

The translator into LPS is in LE2's repository, `migration/solidity/`; the writer
back to Solidity is part of LPS2, `src/syntax/lps_solidity.pl`. Both are open
source under the Apache License 2.0. Developer detail (the files, the tests, the
history) is in the translator's
[README](https://github.com/LogicalContractsOrg/LogicalEnglish2/blob/main/migration/solidity/README.md).
The *ledger*, its three verdicts (*encoded*, *approximated*, *residue*) and the
*residue block* are defined in
[the ideas you will meet](index.md#the-ideas-you-will-meet); the ideas of LPS
(fluent, event, action, causal law, integrity constraint, cycle) are in the
[glossary](../reference/glossary.md).

## A small example

`Vault.sol` is a toy written for this guide: `deposit` is not payable and moves
no tokens, it only records a number, and `borrow` checks that number against a
price read from another contract.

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

The program below is the published twin, with its header (lines 1 to 17: where
the files are, and the disclaimer every twin carries) omitted. It was written by
the translator from the catalogue of published examples, which adds the scenario
at the end and passes no constructor arguments. When you open `Vault.sol`
yourself, you get the same declarations, constraint, law and residue block,
without the scenario, and with one more line,
`initially the feed of the contract is the feed.`: the constructor is run with
its parameter `feed_` as the named constant *the feed*.

<!-- from: examples/migration/solidity/vault/vault.le lines 19-68 -->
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

the knowledge base vault includes:

% deposit
% reverts: Panic 0x11 (arithmetic overflow or underflow)
it must not be true that
    a caller calls deposit with amount an amount
    and the collateral of the caller is a second amount
    and the largest whole number is a thing
    and second amount + amount > the thing.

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

% The final state of the scenario below: what Solidity's semantics give for the same calls (worked out by hand), and what the twin's run
% under LPS2 reaches (checked by the translator's tests; the calls the scenario marks
% as reverted leave no trace):
%   - the collateral of alice is 150
% Run it: Misc > Run in LPS in the Logical English editor, or open it in the LPS2 IDE.
% Who may do what, as queries: the legal view (Misc > Legal View of This LPS Program in the Logical English editor, View > Legal view in the LPS2 IDE).
scenario one is:
    alice calls deposit with amount 100 from 1 to 2.
    alice calls deposit with amount 50 from 2 to 3.
```

What the translator made of each part:

- `collateral` and `debt` are fluents with one argument for the key, declared
  `0 by default` so that an account nobody has written to reads as 0. `feed` is
  a fluent that is `the zero address by default`.
- `deposit` and `borrow` are actions whose first argument is `msg.sender`. The
  wording comes from the identifiers, and the ledger flags it "to review"; the
  `known as` name is the one LPS2 uses internally, so you can reword the
  sentence freely.
- `deposit` has one success path, which became the causal law
  (`when … then …`), and one revert path, the checked `+=`, which became the
  integrity constraint (`it must not be true that …`) headed by its reason,
  `Panic 0x11`.
- `borrow` calls another contract, so it is a residue block. The action is still
  declared, but nothing governs it.

### One run, compared with the EVM

A scenario is a list of calls, each with its time. `from 1 to 2` (or `at 1`)
means the first cycle of the engine, `from 2 to 3` the second, and so on. Give
each call its own cycle: two calls in one cycle are both checked against the
state before the cycle, and then applied one after the other, which is not what
two transactions do.

On the command line of LPS2 (`./lps run examples/migration/solidity/vault/vault.le`,
with the warnings about the three templates that only the residue uses left out),
the run is:

```
events/2         [call_deposit(alice,100)]
fluents/2        [collateral(alice,100)]
events/3         [call_deposit(alice,50)]
fluents/3        [collateral(alice,150)]
fluents/4        [collateral(alice,150)]

success (success)
```

`events/N` lists the calls accepted in the cycle that ends at time N, and
`fluents/N` the state at time N; only stored entries are listed, so the debt of
`alice`, 0 by default and never written, does not appear. The run goes on to
time 4 because the program says `the maximum time is 4`; nothing happens in the
last cycle. Sent to `Vault.sol` itself on an in-process EVM, the same two calls
give the same state:

| Call (from `alice`) | LPS2: collateral, debt | EVM: `collateral(alice)`, `debt(alice)` |
|---|---|---|
| `deposit(100)` | 100, 0 | 100, 0 |
| `deposit(50)` | 150, 0 | 150, 0 |

The EVM side is `examples/migration/solidity/vault/evm/vault_on_evm.cjs` in
LPS2 (solc 0.8.26, `@ethereumjs/vm` 10.1.3, Cancun; run on 8 December 2026). It
deploys `FixedFeed(2)` (`evm/FixedFeed.sol`, a feed whose price anyone can set)
and then `Vault(<the feed's address>)`, and makes the calls from an account
named `alice`. A run that includes `borrow` shows what the residue costs: see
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
3. Right-click a bar of the lane to see why it holds.
4. Select **View ▸ The original this was converted from** to see `Vault.sol`.

On your own installation, the same run is
`LPS_LE2_LIB=<your LE2 checkout> ./lps run examples/migration/solidity/vault/vault.le`,
and `LPS_LE2_LIB=<your LE2 checkout> node examples/migration/solidity/vault/evm/vault_on_evm.cjs`
runs `Vault.sol` on the EVM. To do the same in Remix, deploy `FixedFeed` with the
price 2, deploy `Vault` with the feed's address, and make the calls from one
account; for the second scenario below, call `report(1)` on the feed between the
second `borrow` and the last `deposit`.

To translate a contract of your own:

1. Select **File ▸ Open…** and select a `.sol` file, or a `.zip` of your sources.
2. Read the comment at the top of the document that opens. It counts the elements
   encoded, approximated and kept as residue, and names the constructor
   parameters that became named constants.
3. Write a scenario at the end of the document. The last comment lists each
   action's sentence in the form a scenario needs, for example
   `*a caller* calls deposit with amount *an amount* at 1.`.
4. Click **Run**. A call that the contract would revert is crossed out on the
   **Timeline**; right-click it and ask **why not**.

**View ▸ Legal view: who may do what (Logical English)** turns the twin into a
timeless Logical English program, with one rule for each action (who may make the
call in a given state) and one effect rule for each causal law, which the Logical
English editor queries.

## How Solidity maps to Logical English for LPS

The translator follows every path through each public or external function that
changes state, with modifiers, internal calls, `super` and overrides inlined. A
path that ends in a revert becomes an integrity constraint; a path that succeeds
becomes one causal law for each storage write, each law carrying the conditions
of its path. Paths whose conditions contradict each other are dropped.

The words of each sentence come from the names in the contract. A *wording file*
beside the contract, named after it (`Vault.wording`), gives better ones: one
line for each state variable or function, its name in the twin (`call_deposit`),
a colon and its sentence, with the places in the order of the arguments, as in
`call_deposit: *a caller* deposits *an amount* in the vault`.

| Solidity | Logical English for LPS | Verdict |
|---|---|---|
| `uint256 x` | `the total supply is *an amount*; known as total_supply; 0 by default.` | encoded |
| `mapping(address => uint256)`, nested mappings | `the balance of *an account* is *an amount*; known as balance; 0 by default.` | encoded |
| `bool`, `mapping(address => bool)` | A fact that is started and stopped: `*an account* is on the blacklist` | encoded |
| `address`, `string`, a contract-typed variable | A fluent that holds one value; an address is `the zero address by default` | encoded |
| `uint8` … `uint248`, `int8` … `int256` | Read as `uint256` | wrong; see [Differences in meaning](#differences-in-meaning) |
| An `enum` | A fluent with no default; a function that uses an enum value is residue | encoded / residue |
| `constant`, `type(uint256).max` | A named constant: `the unlimited allowance is 1157…935.` | encoded |
| Constructor | `initially` facts; its parameters become named constants (`the initial owner`) | encoded |
| Public or external function | An action whose first argument is `msg.sender`: `*a sender* transfers *an amount* to *a recipient*; known as transfer.` | encoded |
| `require`, `revert E()`, a modifier's check | An integrity constraint headed by `% reverts: E` | encoded |
| `assert(c)` | An integrity constraint, headed `% reverts: revert` rather than `Panic 0x01` | encoded |
| A checked `+ - *` that can overflow; a `/ %` by a value that can be zero | An integrity constraint headed `Panic 0x11` or `Panic 0x12` | encoded |
| A storage write on a success path | A causal law: `when … then the balance of the recipient that is a second amount becomes second amount + amount.` | encoded |
| `if … else` where both branches succeed | The branch condition on the laws of each branch | encoded |
| `x / y`, `x % y` | `x // y`, `x mod y` | encoded (for `uint256`) |
| A loop over one array parameter, by one of the known patterns | A law or constraint over the elements of a list | encoded |
| `unchecked { … }` | No constraint; one ledger row for each block | see below |
| `emit E(…)` | Nothing of its own: the action records the call | approximated |
| `view` and `pure` functions | Nothing of their own: read the fluents | encoded |
| A contract that inherits a reviewed OpenZeppelin model | `the knowledge base my token extends erc20, pausable.` | encoded |
| `msg.value`, `block.timestamp`, `block.number`, `address(this).balance` | The path that reads it is residue | residue |
| `receive()`, `fallback()` | Nothing: no action, and no row in the ledger | not translated |
| External calls, `delegatecall`, assembly, `try`/`catch`, structs, storage arrays, other loops | A residue block with the function's source; the function's other paths are still translated | residue |

### Reverts and refused calls

LPS2 checks every integrity constraint against the whole call before any causal
law takes effect, so a refused call changes nothing, and a successful call takes
effect whole, because every law of a path carries all of the path's conditions.
Guards that passed are not repeated in the laws: each guard's failure is its own
constraint. The OpenZeppelin `_transfer` becomes two constraints and two laws:

<!-- from: examples/migration/solidity/erc20/erc20.le lines 42-56 -->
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
then the balance of the sender that is a second amount becomes second amount - amount
    and the balance of the recipient that is a third amount becomes third amount + amount.
```

A branch multiplies the paths: `transferFrom` with an allowance of
`type(uint256).max` skips the allowance update. Its laws come in two sets,
one for an unlimited allowance and one for any other. Its constraints do
not, where the branch does not matter: two constraints for the same revert,
one in each branch, are one constraint without the branch, if every failed
check on the way in the other branch is itself a revert (`it must not be
true that a spender moves an amount from an owner to a recipient and the
recipient is equal to the zero address`).

### Mappings, defaults, and writes in one call

A fluent, unlike a mapping, has no value for a key nobody has written;
[`; 0 by default`](../reference/le-for-lps.md#-0-by-default) gives it one, and an
update of an absent entry reads 0 as the old value. Without it, a transfer to an
account with no stored balance would debit the sender and credit nobody. The
laws of one call read the state before the call and then apply the writes in
order, each update reading what the one before it wrote, so two updates of one
entry compose as two `SSTORE`s do: a transfer to yourself leaves the balance
unchanged.

### Checked and unchecked arithmetic

Each checked `+ - *` that can overflow on its path becomes a `Panic 0x11`
constraint against *the largest whole number* (2^256 − 1, a sentence of LE for
LPS), and each
`/ %` whose divisor can be zero a `Panic 0x12` constraint. The translator solves
the path's conditions as linear inequalities and leaves out a Panic path the
function has already excluded: after `require(fromBalance >= value)`,
`fromBalance - value` cannot underflow, so the OpenZeppelin twins have no Panic
constraint on it, while Circle's FiatToken, which checks less, gets four.

Inside `unchecked { … }` there is no constraint. The ledger has one row for each
block:

| What the block's context says | The twin | Verdict |
|---|---|---|
| The path itself excludes the wrap | The plain arithmetic | encoded |
| A comment states the invariant (OpenZeppelin's do) | The plain arithmetic, with `unchecked at …: assumes <the comment>` | approximated |
| Nothing | The wrap itself, `mod 2^256` | encoded, with a note that the contract did not explain it |

### Loops over an array parameter

A `for` loop over one array parameter is translated when it matches one of three
patterns: a `+=` or `-=` keyed by the element (one law for each key in the list,
counted as often as it occurs), a sum into a local variable, or a `require`
inside the loop (a constraint that some element fails it). `xs.length` becomes a
count. A loop that depends on its order (a branch or a `break`), two arrays read
with one index, and a loop over a storage array are residue. The `airdrop` twin
has an example of each.

## Differences in meaning

- **Integer types.** Every integer is read as `uint256`. For a narrower unsigned
  type the overflow constraint uses 2^256 − 1, so a `uint8` that would revert at
  255 does not. For a signed type, a subtraction with a negative result is
  refused as an underflow, `%` is written as `mod` (whose result takes the sign
  of the divisor, where Solidity's takes the sign of the dividend), and the
  bounds of `int256`, including `type(int256).min / -1`, are not modelled. A
  contract whose state uses these types needs checking by hand.
- **Events.** An `emit` has no LPS event of its own; the action is the record of
  the call.
- **Gas.** The twin has no gas: nothing is refused for running out of it.
- **Absence.** With `0 by default`, `it is not the case that the balance of bob is
  a thing` is never true, and a sum or a count over the fluent reads only the
  stored entries.
- **Constructor parameters.** *The initial owner* is a name, not an address. For
  a call to pass an owner check, the scenario must use that name as the caller,
  or you replace the name in the `initially` fact with your scenario's account.

## What is not translated

| In the source | What you see in the twin | What to do |
|---|---|---|
| A call to another contract, `delegatecall`, proxies, assembly, `try`/`catch`, structs, storage arrays, a loop outside the known patterns, `msg.value`, block globals, `address(this).balance`, enum values | A residue block, `% RESIDUE <id> BEGIN … END`, with a `% TODO` line and the function's source | Translate it by hand, as `vault/vault_oracle.le` does below |
| `receive()`, `fallback()` | Nothing, and nothing in the ledger | Write the action by hand |
| Solidity 0.4 to 0.7, or a source that does not compile | A `% TODO` comment with the compiler's errors and the source | Port the source to 0.8 |
| Every contract but the most derived concrete one | Its code inlined into the translated contract, or `extends` for a reviewed model | |

A residue block is a comment, so the twin runs as if the path did not exist:
`Vault`'s `borrow` is accepted and changes nothing. Replace the second deposit
of the scenario with `alice calls borrow with amount 90 from 2 to 3.`, and the
run ends with `collateral(alice,100)` and no debt, where the EVM, with the feed at
2, records a debt of 90.

`vault/vault_oracle.le` fills the residue by hand. It extends the twin, models
the feed as an *event* that the environment reports (it comes from outside the
program; nobody calls it), keeps the reported price in a fluent, and writes
`borrow` as an ordinary constraint and law:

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

`at 1` here is `from 1 to 2`. The run in LPS2 and `vault_on_evm.cjs` agree call
by call:

| Call | LPS2 | EVM | collateral, debt of alice after the call |
|---|---|---|---|
| alice: `deposit(100)` | accepted | succeeds | 100, 0 |
| alice: `borrow(90)` at price 2 | accepted | succeeds | 100, 90 |
| alice: `borrow(150)` | refused | reverts `Undercollateralised` | 100, 90 |
| feed: `report(1)` | event of the environment | succeeds | 100, 90 |
| alice: `deposit(200)` | accepted | succeeds | 300, 90 |
| alice: `borrow(60)` at price 1 | accepted | succeeds | 300, 150 |

Asked why the `borrow(150)` of the third cycle did not happen
(`./lps explain examples/migration/solidity/vault/vault_oracle.le --ask "why_not(happened(call_borrow(alice,150)),4)"`),
LPS2 answers:

```
[refused_by_constraint]
call_borrow(alice,150) did not occur at cycle 4
  it was observed and refused: an integrity constraint held in the state it arrived in — false [happens(call_borrow(alice,150),3,4),holds(feed_price(2),3),holds(collateral(alice,100),3),holds(debt(alice,90),3),100*2<2*(90+150)]
    denial at src(examples/migration/solidity/vault/vault_oracle.le,46,0,le)
```

The answer is in LPS2's internal form. The first line is the verdict. The list
in brackets is the constraint with the values it was checked with:
`happens(call_borrow(alice,150),3,4)` is the call in the cycle from 3 to 4,
`holds(feed_price(2),3)` and the next two are the state at time 3 (price 2,
collateral 100, debt 90), and `100*2<2*(90+150)` is the condition from the
source, which held. *Denial* is LPS's name for an integrity constraint, and
`src(…,46,…)` is its line. In the editor the same answer comes from
right-clicking the crossed-out call, with the line as a link into the program.

`vault_oracle.le` is written by hand and has no `Panic` constraints: an overflow
of `collateral * price` or of `debt + amount`, which reverts `borrow` on chain,
is accepted by the twin.

## Back to Solidity

**Misc ▸ Deploy as Solidity…** writes the program in the editor, an `.lps`
program or a Logical English document for LPS, as one Solidity contract. To
deploy it:

1. Open or write the program.
2. Select **Misc ▸ Deploy as Solidity…**.
3. Read the notes under the contract, then click **Copy source**, or click
   **Open in Remix IDE ↗**, which opens the contract, already compiled, in a new
   Remix workspace.
4. In Remix, select **Deploy & run ▸ Remix VM** and deploy, giving the
   constructor one Remix account for each account the program names.
5. Make the calls that the `@custom:scenario` comment at the top of the contract
   lists.

From the shell, `./lps solidity FILE` writes the contract to standard output, or
the reasons for refusing it to standard error with exit status 1; `--json` adds
the Remix address.

| LPS | Solidity |
|---|---|
| A fluent with no arguments | `bool` |
| A fluent that holds one value for each key, with a zero default | `mapping(K… => V) public f` |
| The same, with no default | The mapping, and `mapping(K… => bool) public hasF` beside it |
| Any other fluent | A set: `mapping(A… => bool)` |
| An action `a(Caller, P…)` | `function a(P…) external`, returning nothing; the caller is `msg.sender`; addresses first, then values; an event named after the action |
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
when the program uses something that has no straight translation:

| Code | What it is |
|---|---|
| `reactive_rule` | A reactive rule (`if … then …`) |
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
refused. A residue block is not in the contract; a note says so.

### What an IERC20 caller sees

The contract is a contract of the program, not of a standard. For the ERC-20
twin written back:

- `transfer`, `approve` and `transferFrom` have the IERC20 selectors, because
  the actions' names and argument order agree, but they return nothing. A caller
  that uses the `IERC20` interface decodes a `bool` from empty return data and
  reverts; `SafeERC20`, which accepts an empty return, works.
- `totalSupply()` and `allowance(address,address)` exist; `balanceOf` does not
  (the getter is `balance`), nor do `name()`, `symbol()` and `decimals()`.
- `transfer` emits `Transfer(address indexed, address indexed, uint256)`, the
  standard event, with the standard topic0. `transferFrom` emits
  `TransferFrom(…)` and `approve` emits `Approve(…)`, so an indexer that follows
  `Transfer` and `Approval` misses both.
- A revert carries its reason as a string, not a custom error.

So a wallet, a block explorer or another contract will not treat it as an
ERC-20. For the vault twin, the functions are `callDeposit(uint256)` and
`callBorrow(uint256)`, after the `known as` names, with other selectors than the
original's, and `callBorrow` (the residue) only emits an event.

Under Solidity 0.8 the contract reverts on an overflow that the program, with
unbounded integers, accepts. The export reports each such `+` or `*` as an
`unbounded_arithmetic` note with the sentence that would close the gap, using
*the largest whole number*. Once you add the sentence, the program refuses what
the chain would. The translator's own `Panic 0x11` constraints use that sentence
already, so a twin gets no such note, and the export writes no check of its own
for them (the addition of Solidity 0.8 reverts first).

### Gas, before you deploy

`./lps solidity FILE --cost` compiles the contract with solc 0.8.26 (optimiser,
200 runs) and replays the program's scenario on an in-process EVM. Each call is
priced as a transaction of its own: cold accounts and slots (EIP-2929), the
storage prices of EIP-2200 against the state before that call, and the refund
capped at a fifth of the gas used (EIP-3529). It reports the deployed and
creation code sizes, and refuses a contract above EIP-170 or EIP-3860; the
deployment gas; and for each call the execution gas (after the refund), the
intrinsic gas with the calldata (21,000 plus EIP-2028's 4 or 16 gas a byte), and
whether it reverted. This is the scenario of the ERC-20 twin:

<!-- from: examples/migration/solidity/erc20/erc20.le lines 123-131 -->
```
scenario one is:
    alice transfers 300 to bob from 1 to 2.
    % the EVM reverts the next call (ERC20InsufficientBalance): the twin's integrity constraints refuse it
    bob transfers 500 to carol from 2 to 3.
    bob approves dan for 200 from 3 to 4.
    dan moves 150 from bob to carol from 4 to 5.
    % the EVM reverts the next call (ERC20InsufficientAllowance): the twin's integrity constraints refuse it
    dan moves 100 from bob to carol from 5 to 6.
    carol transfers 150 to carol from 6 to 7.
```

and these are its figures:

```
info: code_size: the deployed bytecode: 2759 bytes of the EIP-170 limit of 24576 (11.2%).
info: cost_deploy: deployment: 686243 gas of execution, 74576 intrinsic and calldata, 760819 in all.
info: cost_call: alice: transfer(bob, 300): 29986 gas of execution, 21584 intrinsic and calldata, 51570 in all.
info: cost_call: bob: transfer(carol, 500): 2699 gas of execution, 21584 intrinsic and calldata, 24283 in all — it reverted, and on chain the intrinsic is paid anyway.
info: cost_call: bob: approve(dan, 200): 24444 gas of execution, 21572 intrinsic and calldata, 46016 in all.
info: cost_call: dan: transferFrom(bob, carol, 150): 38797 gas of execution, 21940 intrinsic and calldata, 60737 in all.
info: cost_call: dan: transferFrom(bob, carol, 100): 3169 gas of execution, 21940 intrinsic and calldata, 25109 in all — it reverted, and on chain the intrinsic is paid anyway.
info: cost_call: carol: transfer(carol, 150): 5286 gas of execution, 21572 intrinsic and calldata, 26858 in all.
```

The default fork is Cancun, because that is the EVM version solc 0.8.26 compiles
for by default. `--fork prague` or `--fork osaka` prices the same bytecode at a
later fork; for these calls the figures do not change. The report does not apply
the calldata floor of EIP-7623 (Prague), which matters only for calls that do
little work: it does not bind for any call above. `--optimizer-runs N` changes the
figures, and the report names both settings. A program can state a budget, such
as `it must not be true that the gas of transfer is an amount and the amount > 60000.`
(see [Budgets](../reference/le-for-lps.md#310-budgets-and-the-size-of-a-whole-number));
the export then measures without `--cost`, refuses a contract that breaks a
budget, and warns within 20% of it.

Two warnings before you deploy anywhere but a test chain. The contract is not
audited: it is checked against the program's scenario on an EVM, and nobody has
reviewed it for reentrancy, access control beyond the program's constraints, or
upgrades. And it starts with `// SPDX-License-Identifier: UNLICENSED`; choose a
licence before you publish the source.

## How the translation was checked

| Check | What it shows | What it does not show |
|---|---|---|
| The translator's tests (`test_solidity.pl`, 49 tests, all passed on 8 December 2026, SWI-Prolog 10.1.12) | For the seven twins, the 25 expected final values are reached, and the twin refuses exactly the calls marked as reverting | The expected values and reverts were worked out by hand from the Solidity source, not obtained by running the contracts |
| `Vault.sol` on an EVM (`vault/evm/vault_on_evm.cjs`, solc 0.8.26, `@ethereumjs/vm` 10.1.3, 8 December 2026) | Both vault scenarios give the same state as LPS2 after every call | Only this contract was run on an EVM |
| Replay of USDC (`replay/usdc_window_12.le`, mainnet blocks 25968820 to 25968831, data of 13 September 2026) | The FiatToken twin, bound to the chain's state at block 25968819 and fed the window's 822 Transfer, Mint and Burn logs as calls (810 transfers, 10 mints, 2 burns), ends with the chain's total supply and the chain's balance for each of the 848 accounts: 849 values, all equal. A twin without defaults agrees on only 165 of 215 values of the shorter window, so the comparison does discriminate | Every replayed call had succeeded on chain, so the replay says nothing about refusals. A `transferFrom` is replayed as a `transfer` by the owner of the funds, and approvals and allowances are not compared. The twin is of `FiatTokenSubset.sol`, a port to 0.8 of the FiatToken V1 logic that the deployed FiatTokenV2_2 (solc 0.6.12) keeps for transfer, mint and burn, not of V2_2 itself |
| A shorter replay (`replay/usdc_window.le`, blocks 25968821 to 25968823) | 201 calls; 215 values, all equal | As above |
| The way back (LPS2's `tools/solidity_test.pl`, 40 checks, all passed on 8 December 2026) | Five twins written back (ERC-20, Ownable, Pausable, MyToken, FiatToken) compile with no warning, and their scenarios replayed as calls leave the contracts in LPS2's final state (170 values); the refusals and the gas report are as expected | That the contracts written back are compatible with the standards (see [What an IERC20 caller sees](#what-an-ierc20-caller-sees)) |

The headers of twins written before 8 December 2026 say that the final state is
"what the EVM gives"; it is what Solidity's semantics give, worked out by hand.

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
| `vault/` | `Vault.sol`, written for this guide | `vault.le`, `vault_oracle.le`, `vault_view.le` (a legal view in which the price is a question to the user), and `evm/`, which runs the contract on an EVM |
| `replay/` | USDC on mainnet | The two replays, their chain data (`.json`) and results (`.results.md`) |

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
