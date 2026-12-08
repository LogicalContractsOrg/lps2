# Daml and LPS

*Kind: migration guide · Audience: Daml developers · Status: current (checked 2026-12-08)*

This guide is for developers who write Daml and want to run a project's
templates and its Daml Script as a program of LPS, the Logic Production System.
You open the `.daml` source of a project (Daml 3, as the Canton 3.5 SDK
compiles it) and get its *twin*: the same contracts rewritten in Logical English
for LPS, which LPS2 runs command by command. You see the active contracts after
each command, ask why a command was refused, and read who may do what as a set
of rules. In the other direction, **Misc ▸ Export to another system…** writes an
LPS program as a Daml module with a Daml Script that you build and run on
Canton. The translator reads source, not DARs: contract keys, interfaces, time,
`case` and helper functions inside choices are not translated, and Daml Finance
is out of reach; see [What is not translated](#what-is-not-translated).

## Contents

- [At a glance](#at-a-glance)
- [A small example](#a-small-example)
- [Try it](#try-it)
- [How Daml maps to Logical English for LPS](#how-daml-maps-to-logical-english-for-lps)
- [Differences in meaning](#differences-in-meaning)
- [What is not translated](#what-is-not-translated)
- [Back to Daml](#back-to-daml)
- [How the translation was checked](#how-the-translation-was-checked)
- [The published twins](#the-published-twins)
- [See also](#see-also)

## At a glance

| | |
|---|---|
| Reads | Daml 3 source: one `.daml` file, or a `.zip` of a project's `.daml` files (templates, choices, `data` records, Daml Script tests) |
| Writes | A `.le` document in Logical English for LPS for the project's first script, one more document for each other script, and a ledger (`<twin>.ledger.md`). Back: a `Main.daml` module with one `State` contract and the program's scenario as a Daml Script |
| Needs | Logical English 2 (LE2) installed beside LPS2, as on the hosted service: both translators are LE2's. Nothing of Daml is needed to translate or run a twin. To build and run an exported module you need the Daml SDK (`dpm` 3.5, which brings Canton and needs a JDK 17 or later) |
| Checked against | 22 Daml Scripts of 11 projects made from the SDK's own templates (SDK 3.5.10): 18 run on a Canton 3.5 sandbox, 4 on Daml Script's in-memory ledger (the IDE Ledger) because they set the time. The way back: the 22 twins exported, built and run on the Canton sandbox |
| Result | 18 of the 22 scripts end, in the twin, with exactly the active contracts that Daml ends with (Daml runs of 15 September 2026; compared again on 8 December 2026). All 22 exported twins end on Canton in LPS2's final state (18 October 2026). See [How the translation was checked](#how-the-translation-was-checked) |
| Twins | `examples/migration/daml/` in LPS2: 22 programs in 11 folders |
| Licence of the twins | Apache License 2.0, the licence of the SDK templates they come from; each folder keeps Digital Asset's notice |

Both translators are in LE2's repository, in `migration/daml/`
(`daml_twin.pl` one way, `daml_export.pl` the other), open source under the
Apache License 2.0; LPS2 reaches them through its LE2 installation. The
translator's
[README](https://github.com/LogicalContractsOrg/LogicalEnglish2/blob/main/migration/daml/README.md)
has the developer detail and the history of the checks. In this guide a
*ledger* is Canton's; the translator's report on what it translated is the
*translation ledger*, which with its verdicts (*encoded*, *approximated*,
*residue*) is defined in
[the ideas you will meet](https://le2.logicalcontracts.com/docs/user/integrations/index.md#the-ideas-you-will-meet).

## A small example

The SDK's `skeleton` template has one template, `Asset`, with one consuming
choice, `Give`:

<!-- from: examples/migration/daml/skeleton/sources/main/daml/Main.daml -->
```haskell
module Main where

type AssetId = ContractId Asset

template Asset
  with
    issuer : Party
    owner  : Party
    name   : Text
  where
    ensure name /= ""
    signatory issuer
    observer owner
    choice Give : AssetId
      with
        newOwner : Party
      controller owner
      do create this with
           owner = newOwner
```

Its test, `setup`, creates Alice's TV, has Alice give it to Bob, and has Bob
give it back:

<!-- from: examples/migration/daml/skeleton/sources/test/daml/Test.daml -->
```haskell
module Test where

import Main

import Daml.Script

setup : Script AssetId
setup = script do
-- user_setup_begin
  alice <- allocatePartyByHint (PartyIdHint "Alice")
  bob <- allocatePartyByHint (PartyIdHint "Bob")
  aliceId <- validateUserId "alice"
  bobId <- validateUserId "bob"
  createUser (User aliceId (Some alice)) [CanActAs alice]
  createUser (User bobId (Some bob)) [CanActAs bob]
-- user_setup_end

  aliceTV <- submit alice do
    createCmd Asset with
      issuer = alice
      owner = alice
      name = "TV"

  bobTV <- submit alice do
    exerciseCmd aliceTV Give with newOwner = bob

  submit bob do
    exerciseCmd bobTV Give with newOwner = alice
```

This is the twin that the translator writes for the two files, with its header
omitted (lines 1 to 17: what the program is, and the disclaimer that every twin
carries):

<!-- from: examples/migration/daml/skeleton/skeleton.le lines 19-95 -->
```
the target language is: lps.

the maximum time is 5.

the actions are:
    *a party* creates the asset *an asset* with issuer *an issuer*, owner *an owner* and name *a name*; known as create_asset.
    *a party* archives the asset *an asset*; known as archive_asset.
    *a party* exercises give on the asset *an asset* with new owner *a new owner* creating *a second asset*; known as give.

the fluents are:
    *an asset* is an asset with issuer *an issuer*, owner *an owner* and name *a name*; known as asset.

the knowledge base skeleton includes:

the text of "the source main/daml/Main.daml" is at "sources/main/daml/Main.daml".

the text of "the source test/daml/Test.daml" is at "sources/test/daml/Test.daml".

% Asset: a party creates one; its signatories must be the one who submits (Daml's authorization)
when a party creates the asset an asset with issuer an issuer, owner an owner and name a name
then the asset is an asset with issuer the issuer, owner the owner and name the name.

it must not be true that
    a party creates the asset an asset with issuer an issuer, owner an owner and name a name
    and the party is different from the issuer.

it must not be true that
    a party creates the asset an asset with issuer an issuer, owner an owner and name a name
    and the name is equal to "".

it must not be true that
    a party creates the asset an asset with issuer an issuer, owner an owner and name a name
    and the asset is an asset with issuer a second issuer, owner a second owner and name a second name.

% Asset: archiving one (Daml's Archive choice) is for its signatories, and it must be active
when a party archives the asset an asset
    and the asset is an asset with issuer an issuer, owner an owner and name a name
then it is not the case that the asset is an asset with issuer the issuer, owner the owner and name the name.

it must not be true that
    a party archives the asset an asset
    and the asset is an asset with issuer an issuer, owner an owner and name a name
    and the party is different from the issuer.

it must not be true that
    a party archives the asset an asset
    and it is not the case that the asset is an asset with issuer an issuer, owner an owner and name a name.

% Asset.Give (consuming): the controller (owner) must submit it, and the contract must be active
when a party exercises give on the asset an asset with new owner an owner creating a second asset
    and the asset is an asset with issuer an issuer, owner a second owner and name a name
then the second asset is an asset with issuer the issuer, owner the owner and name the name
    and it is not the case that the asset is an asset with issuer the issuer, owner the second owner and name the name.

it must not be true that
    a party exercises give on the asset an asset with new owner an owner creating a second asset
    and the asset is an asset with issuer an issuer, owner a second owner and name a name
    and the party is different from the second owner.

it must not be true that
    a party exercises give on the asset an asset with new owner an owner creating a second asset
    and it is not the case that the asset is an asset with issuer an issuer, owner a second owner and name a name.

it must not be true that
    a party exercises give on the asset an asset with new owner an owner creating a second asset
    and the asset is an asset with issuer an issuer, owner a second owner and name a name
    and the name is equal to "".

% Daml (the script run on a Canton sandbox, or on the IDE Ledger of Daml Script when the script sets the time) ends with these active contracts (their payloads;
% the ids are the ledger's):
%   - asset(alice,alice,"TV")
% The twin's final state under LPS2 (`lps state`) is compared with it by test_daml.pl.
scenario setup is:
    % the Daml Script setup
    alice creates the asset alice_tv with issuer alice, owner alice and name "TV" from 1 to 2.
    alice exercises give on the asset alice_tv with new owner bob creating bob_tv from 2 to 3.
    bob exercises give on the asset bob_tv with new owner alice creating c1 from 3 to 4.
```

Line by line, with the LPS terms defined in the [glossary](../reference/glossary.md)
and the sentences in [Logical English for LPS](../reference/le-for-lps.md):

| Daml | Twin |
|---|---|
| `template Asset with issuer, owner, name` | The *fluent* `*an asset* is an asset with issuer …` (a fact that holds until something ends it): one active contract, keyed by its id |
| `createCmd Asset`, the implicit `Archive`, `choice Give` | Three *actions*, each a sentence whose first place is the submitting party; `known as` gives the name LPS2 prints |
| `create this with owner = newOwner` in the consuming `Give` | A *causal law* (`when … then …`, line 68) that ends the old contract and starts the new one |
| `signatory issuer` | Line 41 (create) and line 58 (`Archive`): the submitter must be the issuer |
| `ensure name /= ""` | Line 45 (create) and line 82 (the contract that `Give` creates) |
| `controller owner` | Line 73: the exerciser must be the owner |
| Exercise or archive of an inactive contract; create with an id in use | Lines 78, 63 and 49 |
| `observer owner` | Nothing (approximated) |
| `setup` | The *scenario*: one command per *cycle* of the engine (`from 1 to 2` is the first); parties named by their hints in lower case, contract ids by the names the script binds (`aliceTV` → `alice_tv`; the unbound last one is `c1`) |
| The user-management lines of `setup` | Nothing (approximated) |

Each `it must not be true that …` sentence is an *integrity constraint*: it
refuses the action when its conditions hold. The two `the text of … is at …`
lines point at the sources, for **View ▸ The original this was converted
from**. `the maximum time is 5` lets the run go one cycle past the last
command, so that the state after the script is shown. The comment above the
scenario holds the active contracts that Daml ended with.

### One run, compared with Daml

This is the run on the command line, from an LPS2 checkout with LE2 beside it:

```
$ LPS_LE2_LIB=<your LE2 checkout> ./lps run examples/migration/daml/skeleton/skeleton.le
events/2         [create_asset(alice,alice_tv,alice,alice,"TV")]
fluents/2        [asset(alice_tv,alice,alice,"TV")]
events/3         [give(alice,alice_tv,bob,bob_tv)]
fluents/3        [asset(bob_tv,alice,bob,"TV")]
events/4         [give(bob,bob_tv,alice,c1)]
fluents/4        [asset(c1,alice,alice,"TV")]
fluents/5        [asset(c1,alice,alice,"TV")]

success (success)
```

Each `events/N` line is a command that LPS2 accepted, and the `fluents/N` line
under it is the set of active contracts after that command; `fluents/5` is the
extra cycle that `the maximum time is 5` allows. The output uses the `known as`
names and LPS2's own notation, `asset(Id, Issuer, Owner, Name)`. The same
script, run by `dpm script` on a Canton 3.5 sandbox, ended with one active
contract:

| | Contract | issuer | owner | name |
|---|---|---|---|---|
| Daml | `Asset`, id assigned by the ledger | Alice | Alice | `"TV"` |
| Twin | `c1` | `alice` | `alice` | `"TV"` |

The two are compared on the payloads, because the ledger's contract ids are
hashes that the twin cannot know.

LPS2 also explains each contract. Asked why `c1` is active at cycle 4, it names
the command and the law, with its line in the twin:

```
$ LPS_LE2_LIB=<your LE2 checkout> ./lps explain examples/migration/daml/skeleton/skeleton.le --ask 'why(holds(asset(c1,alice,alice,"TV")),4)'
[holds]
asset(c1,alice,alice,"TV") holds at cycle 4
  initiated at cycle 3 and has persisted since — by happens(give(bob,bob_tv,alice,c1),3,4)
    initiated causal law at src(examples/migration/daml/skeleton/skeleton.le,68,0,le) — initiated(happens(give(A,B,C,D),E,F),asset(D,G,C,H),[holds(asset(B,G,I,H),E)])
```

In the editor you ask the same question by right-clicking a bar of the fluent on
the **Timeline**, and the line of the law is a link into the program.

A command that Daml would reject is refused, and `lps run` simply leaves it out
of the `events/N` lines. To see the refusal on the command line, add the
command with `--observe` and ask *why not*. Here Alice exercises `Give` on
`alice_tv`, which was archived at cycle 3:

```
$ LPS_LE2_LIB=<your LE2 checkout> ./lps explain examples/migration/daml/skeleton/skeleton.le --observe "give(alice,alice_tv,carol,carol_tv)@4" --ask "why_not(happened(give(alice,alice_tv,carol,carol_tv)),5)"
[refused_by_constraint]
give(alice,alice_tv,carol,carol_tv) did not occur at cycle 5
  it was observed and refused: an integrity constraint held in the state it arrived in — false [happens(give(alice,alice_tv,carol,carol_tv),4,5),holds(not(asset(alice_tv,A,B,C)),4)]
    denial at src(examples/migration/daml/skeleton/skeleton.le,78,0,le)
```

The constraint at line 78 is the twin's form of Daml's "contract not active"
error.

## Try it

On the hosted service the translators are available to every signed-in visitor
(see [the sign-in](index.md#the-ideas-you-will-meet)). On your own installation,
start LPS2 with LE2 beside it ([Logical English](../guide/ide.md#logical-english)
in the guide to the editor); without LE2, a `.daml` file opens as plain text.

To run the small example and see a command refused:

1. Open <https://lps2.logicalcontracts.com/ide?example=migration/daml/skeleton/skeleton.le>,
   or select **File ▸ Open example from server…** and open *daml twin: skeleton*.
2. Click **Run**, then open the **Timeline**. It shows the three commands and
   the asset contracts that they create and archive.
3. At the end of the scenario, add a command that exercises `Give` on a contract
   that is already archived:
   `alice exercises give on the asset alice_tv with new owner carol creating carol_tv from 4 to 5.`
4. Click **Run** again. On the **Timeline** the new command is crossed out in
   red, as `submit` would fail in Daml.
5. Right-click the crossed-out command and ask **why not**. The answer names the
   constraint at line 78, *the contract must be active*, with the values it was
   checked with.
6. Select **View ▸ The original this was converted from** to see `Main.daml`
   and `Test.daml`.

To translate a project of your own:

1. Put the project's `.daml` files in a `.zip` file. The translator reads all
   the modules of a zip together, so a script in `Test.daml` becomes the
   scenario of the templates in `Main.daml`. You can also open one `.daml`
   file, but then it has no scenario unless the file holds a script.
2. Select **File ▸ Open…** and select the `.zip` or the `.daml` file.
3. Read the status line and the comment at the top of the document that opens.
   They count the elements encoded, approximated and kept as residue, for
   example *skeleton: 5 source elements encoded, 5 approximated, 0 residue.*
4. Click **Run**.

The skeleton project opened this way gives the published twin without the
comment that holds Daml's final state, because that comment comes from running
the script on Canton, which the translator does not do when you open a file.

**View ▸ Legal view: who may do what (Logical English)** turns the twin into a
timeless Logical English program, with one permission rule for each command (the
command is allowed when none of its constraints applies) and one effect rule for
each causal law. The legal view opens in a tab of its own, and LE2 answers its
questions: whether a party may exercise a choice on a given contract, and what
the choice changes.

## How Daml maps to Logical English for LPS

| Daml | Logical English for LPS | Note |
|---|---|---|
| `template Asset with issuer, owner, name` | A fluent keyed by the contract id: `*an asset* is an asset with issuer *an issuer*, owner *an owner* and name *a name*` | A field of a record type is flattened: `iou : Iou` gives `iou issuer`, `iou owner`, … |
| `ensure` | One constraint for each conjunct, on every create of the template, inside choices too | A conjunct the twin cannot state is listed in the translation ledger |
| `signatory` | On each create, one constraint for each signatory: the submitter, or the authorizers of the enclosing choice, must include it | A list of signatories gives a constraint on each member |
| `observer` | Nothing | Approximated; see [Differences in meaning](#differences-in-meaning) |
| `choice` (consuming), `preconsuming`, `postconsuming` | An action of the exerciser on a contract id, `*a party* exercises give on the asset *an asset* with new owner *a new owner* creating *a second asset*`, and a law that ends the contract | The three are read alike; see [Differences in meaning](#differences-in-meaning) |
| `nonconsuming choice` | The same action, without the law that ends the contract | |
| `controller` | A constraint: the exerciser must be the controller | |
| `create` in a choice | The same law starts the new contract | |
| `fetch` | A condition that the contract is active | |
| `archive`, the implicit `Archive` choice | An action, or a law, that ends the contract; one constraint for each signatory, so the archiver must be every signatory | `Archive` is controlled by all the signatories |
| Exercise of a contract that is not active | Refused by a constraint | |
| A nested `exercise` | Put into the outer choice | Transient contracts never reach the state |
| `assert`, `assertMsg`, `===` in a choice | Constraints on the choice, one for each conjunct | |
| A Daml Script: `submit`, `submitMustFail`, `createCmd`, `exerciseCmd`, `createAndExerciseCmd`, `archiveCmd`, `allocateParty`, `let`, helper scripts | A scenario with one command for each cycle; parties are constants named by their hints | `submitMustFail` is a command that LPS2 refuses |
| `query`, `queryContractId`, the script's own assertions, user management (`validateUserId`, `createUser`), time | Nothing | Approximated: listed in the translation ledger as not observed |
| The project's other scripts | Programs of their own, `<project>_<script>.le`, each of which [extends](../reference/le-for-lps.md#11-extends--a-knowledge-base-built-on-others) the first and has its own scenario | |

### Contract ids are named by the scenario

LPS cannot invent ids, so the id of each contract that a command creates is a
*place* (an argument) of the command's action, and the scenario supplies it,
using the name that the script binds the result to. A constraint refuses a
create whose id names an active contract. When you write commands yourself,
give each new contract a new name.

### Authorization is a set of constraints

`signatory`, `controller`, `ensure` and the rule that only active contracts can
be exercised are each one `it must not be true that` sentence, and each sentence
repeats the command it governs, which is why a twin is often two or three times
longer than its Daml. The legal view puts the constraints of each command back
together as one permission.

### Scripts are scenarios

Each `submit` becomes one command in one cycle. A `submitMustFail` becomes the
same command with a comment above it, and the twin refuses it:

```
    % Daml refuses the next command (submitMustFail): the twin's integrity constraints refuse it
```

The statements that only read the ledger (`query`, `queryContractId`), the
assertions of the script, user management and time leave nothing in the
scenario. A project with several scripts gets one program for each; for
example, `quickstart_trade_test.le` starts with
`the knowledge base quickstart_trade_test extends quickstart.`

## Differences in meaning

- **Visibility.** The twin has no observers, so every party sees every
  contract. In Daml a party that is not a stakeholder (and has not been given
  the contract by explicit disclosure) cannot fetch or exercise it, even as a
  controller. The twin accepts such a fetch or exercise where Daml rejects it.
- **Consuming kinds.** The twin reads a choice body on the state before the
  command, so a body that fetches its own contract succeeds in the twin
  whatever the kind. In Daml a `consuming` or `preconsuming` choice archives the
  contract before its body runs, so only a `postconsuming` (or nonconsuming)
  body can fetch it.
- **One submitting party.** The twin reads `submit` and `submitMustFail` by one
  party; a submission that acts as several parties is not read.
- **Commands in one cycle.** LPS2 checks the commands of one cycle together,
  and if a constraint refuses one, none of them takes effect. The translator
  writes one command per cycle, which matches one transaction per `submit`;
  keep to that when you add commands.
- **`createAndExerciseCmd`** becomes two commands in two cycles, so the created
  contract is active for one cycle, and a refused exercise leaves it active.
- **Values read from the ledger.** The scenario is worked out from the script
  without a ledger, so a value that the script reads with `query` or
  `queryContractId` and passes to a command is not known. This is why
  `compose_test_trade` ends differently.
- **Time.** The twin has no ledger time (see the next section).

## What is not translated

| In the source | What you see in the twin | What to do |
|---|---|---|
| Contract keys, interfaces and `implements`, type classes and `instance`, `data` types that are not records | A residue block with the Daml source | Translate it by hand |
| `case`, text functions (`T.length`), helper functions that a choice calls | The conjunct or the choice as a residue block, or a note in the translation ledger | The same |
| A choice that adds to a list in a field (`newObserver :: observers`) | A residue block with the reason | The same |
| Time: `getTime`, `setTime`, `passTime`, `addRelTime` | Residue, including a choice that reads the ledger's time | Write the time as a fluent that the scenario sets |
| Daml Finance | Nothing useful: its templates call interfaces that come as built DARs, not as source | Not supported |

A residue block is a comment, so the twin runs as if the choice did not exist.
In the quickstart's `Iou`, for example, two choices are kept as residue:

<!-- from: examples/migration/daml/quickstart/quickstart.le lines 201-211 -->
```
% RESIDUE iou_iou_add_observer BEGIN: choice Iou_AddObserver of Iou
% TODO: translate the fragment below by hand, or with the Contract Assistant (residue mode); it was not translated automatically
% `(newObserver :: observers)` adds to a list held in a place, which LE cannot yet say (a list is a value, not a collection a law changes)
% RESIDUE iou_iou_add_observer END

% RESIDUE iou_choice_1 BEGIN: choice
% TODO: translate the fragment below by hand, or with the Contract Assistant (residue mode); it was not translated automatically
% inside the template, outside the subset (a key, an interface instance, a choice the reader did not parse)
%   daml:
%   | choice Iou_RemoveObserver : IouCid
% RESIDUE iou_choice_1 END
```

The second block holds only the first line of the choice that the reader could
not parse; the whole choice is in `sources/`. The *Contract Assistant* that the
blocks mention is an assistant of the hosted service that can propose a
translation of a residue block.

## Back to Daml

<a id="exporting-to-daml"></a>

**Misc ▸ Export to another system…** writes a Logical English document for LPS,
a twin or a program of your own, as a Daml module with a Daml Script. The module
shows that the translation works in both directions; it is not the Daml that
you would put into service (see [Before you use the module](#before-you-use-the-module)).

To export and run it:

1. Open the document. Its first line must be `the target language is: lps.`
2. Select **Misc ▸ Export to another system…**. If more than one format can
   write the document, choose *Daml (Canton): the program as one State
   contract, each action a choice, with its scenario as a Daml Script*.
3. Read the notes of the window *Exported as Daml (Canton): …*, then click
   **Copy** or **Save…** to keep `Main.daml`.
4. Make a package: put `Main.daml` in `daml/`, beside this `daml.yaml` (the one
   the translator's own checks use; change the name as you like):
   ```yaml
   sdk-version: 3.5.10
   name: exported
   source: daml
   version: 0.0.1
   dependencies:
     - daml-prim
     - daml-stdlib
     - daml-script
   build-options:
     - -Wno-template-interface-depends-on-daml-script
   ```
5. Run `dpm build`, and start `dpm sandbox` in another terminal.
6. Run the script:
   `dpm script --dar .daml/dist/exported-0.0.1.dar --script-name Main:scenario --ledger-host localhost --ledger-port 6865 --upload-dar true --output-file final.json`.

`final.json` holds the final `State`: one field for each fluent, a list of
records whose fields are named after the places of the Logical English
templates, with each party as its full party id (`alice::1220…`). Compare it
with the last `fluents/N` line of `lps run`. The script allocates its parties
by fixed hints, so it runs once on a given sandbox; to run it again, restart
the sandbox or change the hints in `scenario`.

### One State contract

The module cannot find a contract from the values of an LPS fluent: contract
keys in Canton 3.x need Daml-LF 2.3 or later and are not unique (see
[contract keys](https://docs.canton.network/appdev/modules/m3-contract-keys.md)
in the Canton documentation). The exporter therefore puts the whole LPS state in
one contract:

- `template State` has an `operator` party as its signatory and every party of
  the program as an observer. Each fluent is a field that holds a list of
  records; a fluent with no places is a `Bool`.
- Each action is a choice of `State`, controlled by the acting party, the
  action's first place (the operator when that place is not a party).
- A constraint on an action is an `assertMsg` before the update, whose message
  gives the constraint's line in the program; a constraint on states is an
  `assertMsg` on the new state.
- The causal laws are the update, computed on the state before the choice:
  the records that the laws end are filtered out and the new records added,
  with `dedup` because a fluent is a set.
- `initially` is the `State` that the script creates. The scenario submits each
  command with `trySubmit`, so a refused command leaves the state as it was, as
  in LPS2.

For the skeleton twin above, the exporter writes a module of 105 lines. The
record, the head of `State`, and the `Give` choice:

```haskell
data Asset = Asset with
    asset : Text
    issuer : Party
    owner : Party
    name : Text
  deriving (Eq, Show, Ord)

template State
  with
    operator : Party
    parties : [Party]
    asset : [Asset]
  where
    signatory operator
    observer parties

    choice Give : ContractId State
      with
        party : Party
        assetArg : Text
        newOwner : Party
        secondAsset : Text
      controller party
      do
        -- Logical English line 73: it must not be true that
        assertMsg "refused by the constraint at line 73 of the program (Give)" (not (any (\r41 -> (let v122 = r41.owner in r41.asset == assetArg && ((party /= v122)))) this.asset))
        -- Logical English line 78: it must not be true that
        assertMsg "refused by the constraint at line 78 of the program (Give)" (not ((not (any (\r42 -> r42.asset == assetArg) this.asset))))
        -- Logical English line 82: it must not be true that
        assertMsg "refused by the constraint at line 82 of the program (Give)" (not (any (\r43 -> (let v129 = r43.name in r43.asset == assetArg && ((v129 == "")))) this.asset))
        -- Logical English line 68: when a party exercises give on the asset an asset with new …
        let assetNew = dedup (filter (\r -> not ((let v130 = r.issuer; v131 = r.owner; v132 = r.name in r.asset == assetArg && any (\r44 -> r44.asset == assetArg && r44.issuer == v130 && r44.owner == v131 && r44.name == v132) this.asset))) this.asset ++ concatMap (\r45 -> (let v133 = r45.issuer; v135 = r45.name in (if r45.asset == assetArg then [Asset with asset = secondAsset; issuer = v133; owner = newOwner; name = v135] else []))) this.asset)
        let next = this with asset = assetNew
        create next
```

and the scenario:

```haskell
scenario : Script (Optional State)
scenario = script do
  operator <- allocatePartyByHint (PartyIdHint "Operator")
  p_alice <- allocatePartyByHint (PartyIdHint "alice")
  p_bob <- allocatePartyByHint (PartyIdHint "bob")
  s0 <- submit operator do
    createCmd State with
      operator = operator
      parties = [p_alice, p_bob]
      asset = []
  -- observed at 2
  r1 <- trySubmit p_alice (exerciseCmd s0 CreateAsset with party = p_alice; assetArg = "alice_tv"; issuer = p_alice; owner = p_alice; name = "TV")
  let s1 = either (const s0) identity r1
  -- observed at 3
  r2 <- trySubmit p_alice (exerciseCmd s1 Give with party = p_alice; assetArg = "alice_tv"; newOwner = p_bob; secondAsset = "bob_tv")
  let s2 = either (const s1) identity r2
  -- observed at 4
  r3 <- trySubmit p_bob (exerciseCmd s2 Give with party = p_bob; assetArg = "bob_tv"; newOwner = p_alice; secondAsset = "c1")
  let s3 = either (const s2) identity r3
  queryContractId operator s3
```

The code is generated from the program's logic, not written for reading: each
condition is a search over the records of a fluent (`any (\r -> …) this.asset`),
in the order of the Logical English sentence, and a comment above each part
gives the sentence's line. The contract ids of the twin come back as `Text`
fields, not as `ContractId`s, because the module has only one contract. This
version of the module has not been run on Canton: the last run of exported
twins on Canton was on 18 October 2026, before the line comments were added and
before the generated conditions were simplified (see
[How the translation was checked](#how-the-translation-was-checked)).

### Types

The exporter finds the types in the program. A place that holds an acting party,
or shares a variable with one, is a `Party`. A number, or a place that a law
compares or computes with, is a `Decimal`. A list is `[Party]` when one of its
members is a party, when a law puts a member of it in a party's place, or when
the place is called a list of parties (`*an observers party list*`, as a twin
calls a Daml `[Party]` field); any other list is `[Text]`. A date is a `Date`.
Everything else is `Text`. A party that a law names (`the treasury`) becomes a
field of `State` that the script allocates. A fluent's default (`0 by default`)
is its value when no record holds one.

### Rules, reactive rules and Daml companions

A *rule*, a timeless sentence that is true when its conditions are true, becomes
a Daml function from the places the program knows to the list of the places it
asks for. `the preceding business day for a trade of a date is a second date`,
asked with the trade and the date, becomes
`thePrecedingBusinessDayForOfIs_bbf : State -> Text -> Date -> [Date]` (`b` for
a place that is known, `f` for one that is asked for). There is one function for
each way the program asks the rule, so recursive rules become recursive
functions. *Intensional fluents* (fluents that a rule defines) and the program's
tables of facts become functions in the same way.

A *reactive rule*, an `if … then …` sentence by which the program acts on its
own, becomes the operator's nonconsuming choice `ReactiveCycle` when its
conditions read only the state. The choice takes each action that the reactive
rules call for and the constraints allow, and the script exercises it once for
each of LPS's cycles.

Some programs leave a few predicates, usually calendar arithmetic, to Prolog in
a companion `.lps` file. Those have no Logical English to translate, so you
write them in Daml in a *Daml companion*: a file named after the knowledge base,
with the extension `.daml`, beside the program (`interest_rate_reset.daml` for
`the knowledge base interest rate reset`). When a function is missing, the
export is refused, and the message gives its name and its Daml type, for example
`daysBetween_fbb : Date -> Date -> [Decimal]`.
`examples/finance/interest_rate_reset/interest_rate_reset.daml` in LPS2 is a
complete companion.

### What is refused

The exporter writes nothing for a program that has one of these. Instead a
window whose title ends with *— not translatable* lists each problem with its
line, as a link, and the reason:

| In the program | Why |
|---|---|
| A reactive rule that reacts to an event | Nothing on the ledger watches for events: that needs an off-ledger program, such as the Daml Triggers of Daml 2 (deprecated in 2.10). The exporter writes none |
| A reactive rule that takes an action of a party | In Daml only that party can take it, not the operator's cycle |
| A composite event (an event defined as a sequence of others) | Not translated |
| A constraint that relates two actions | Daml submits one command at a time |
| A goal to achieve | Daml has no planner |
| A place that holds a party in one sentence and a list in another | Daml's types differ |
| A predicate left to Prolog with no Daml companion | See above |
| An error in the program's LPS reading | |

For example, LPS2's `examples/le/bank_transfer.le` is refused because of its
reactive rules:

```
line 19 — a reactive rule (if ... then the program acts on its own) whose condition is an event, or whose conclusion is not a list of actions: Daml has no agent watching events — a program off the ledger must do that
```

**Write anyway, with residues** in that window writes the parts that can be
translated, and adds each part that cannot, with its line and the reason, as a
comment at the end of the module. A partial module has never been run on
Canton.

### Before you use the module

One contract holds every fluent, every party sees all the data, and every
choice consumes that one contract and creates it again, so commands that arrive
together compete for it. `ReactiveCycle` takes the actions of one cycle one
after another, each on the state that the previous one left, where LPS takes
them together on the state before the cycle; the two differ only when actions
of one cycle bear on each other. Numbers are `Decimal`, which is `Numeric 10`:
38 significant digits, 10 of them after the point, and an overflow aborts the
transaction. LPS has unbounded whole numbers and floating-point fractions, so a
program with very large numbers or fine fractions can end in another state, or
fail on Canton.

## How the translation was checked

| Check | Against | What was compared | Result |
|---|---|---|---|
| Twins against Daml | 22 Daml Scripts of 11 projects from the templates of SDK 3.5.10. 18 ran on a Canton 3.5 sandbox; the 4 that set the time (`test_restrictions`, `coinIssuance`, `locking`, and `simple_iou_test` of `parties`) ran on Daml Script's IDE Ledger, because the sandbox ran on wall-clock time | For each script, the payloads of the active contracts at the end, against the twin's final state in LPS2; contract ids left out | 18 of 22 scripts end with exactly Daml's contracts, among them the quickstart's delivery-versus-payment trade (nested exercises, transient contracts) and every `submitMustFail` as a refused command. The 4 others are below. Daml ran in September 2026; the comparison was repeated on 8 December 2026 with the same result |
| Twins written back | The same Canton 3.5 sandbox | Each of the 22 twins exported, built with `dpm build`, its script run on Canton; the final `State` against LPS2's final state. A mutant module (no law ends anything) must end elsewhere | 22 of 22 end in LPS2's state; 19 of the 22 mutants end elsewhere (the other three scenarios end no contract). 18 October 2026 |
| LPS2's own programs written back | The same | The two finance examples, and the Logical English examples that the exporter accepts | Both finance examples, and `token.le` and `fee_token.le`, end in LPS2's state. 18 October 2026 |

The four scripts that end differently, and why (the comment above each of
their scenarios holds the contracts that Daml ended with, so you can see the
difference in LPS2):

- `restrictions`: `Redeem` reads the ledger's time and branches on a `case`, and
  the `ensure` uses `T.length` and `T.isUpper`. These are residue, so the twin
  keeps IOUs that Daml redeems.
- `compose_test_trade`: the script passes a value read with `queryContractId` to
  a create.
- `coin_issuance`: `Lock` takes a maturity time and `Clawback` and `Unlock`
  compare it with `getTime`, so the lock and what follows it are skipped.
- `multiparty`: `Sign` uses `elem` on a helper function and `Finalize` compares
  sorted lists. Both are residue, so the twin ends with the `Pending` contract
  that Daml finalizes into an `Agreement`.

The exporter has changed since the last run on Canton (it now writes line
comments and simpler conditions, and partial modules), and no module it writes
today has been built on Canton. The README lists what has changed and which of
LPS2's examples it accepts today.

## The published twins

The twins are in LPS2's `examples/migration/daml/`; **File ▸ Open example from
server…** lists them as *daml twin: …*. Each folder holds the twin, one more
program for each further script, the translation ledgers, and in `sources/` the
Daml files it was made from, unchanged.

| Folder | SDK template | What it shows |
|---|---|---|
| `skeleton` | `skeleton` | This guide's example |
| `token` | `daml-intro-daml-scripts` | Tokens a party may issue only to itself; four scripts, with `submitMustFail` |
| `simple_iou`, `contact` | `daml-intro-choices` | Consuming and nonconsuming choices |
| `restrictions` | `daml-intro-constraints` | `ensure` and `assertMsg`; time and text functions as residue |
| `parties` | `daml-intro-parties` | Proposals, authorization and delegation |
| `quickstart` | `quickstart-java` | Issue, transfer, split, merge, and a delivery-versus-payment trade |
| `compose` | `daml-intro-compose` | Nested exercises; seven scripts |
| `coin_issuance`, `locking`, `multiparty` | `daml-patterns` | Issue by proposal and acceptance, locking, a multi-party agreement |

The sources are the Daml SDK's own templates (`dpm new`), © Digital Asset
(Switzerland) GmbH and its affiliates, under the Apache License 2.0; each
`sources/` folder has the licence and a `NOTICE.txt`. The twins are offered
under the same licence, "as is", with the disclaimer that each twin's header
repeats. Digital Asset took no part in this work and did not review it.

## See also

- [Other systems and LPS](index.md) and [the Migration Gallery](gallery.md)
- [Solidity and LPS](solidity.md), [Drools and LPS](drools.md)
- [Logical English for LPS](../reference/le-for-lps.md):
  [integrity constraints](../reference/le-for-lps.md#37-it-must-not-be-true-that---integrity-constraints),
  [observations](../reference/le-for-lps.md#39-observations),
  [what has no LPS reading](../reference/le-for-lps.md#8-what-has-no-lps-reading-is-refused);
  the [glossary](../reference/glossary.md)
- [Using the editor: the menus](../guide/ide.md#the-menus) and
  [Asking why](../guide/ide.md#asking-why)
- [Daml and Canton documentation](https://docs.canton.network/), and its
  [Canton for Ethereum developers](https://docs.canton.network/appdev/modules/m2-canton-for-ethereum-devs.md)
- [The Daml repository](https://github.com/digital-asset/daml) and
  [the Canton repository](https://github.com/digital-asset/canton)
