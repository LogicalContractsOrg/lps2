# Ponens's own policies

The policies of Ponens that belong to no pack: how an AI coding agent should work (read before editing, test before committing, prove before a high-stakes change).

The 39 policies of Ponens that are in no pack (this translator calls them `ponens-defaults`), as a program of Logical English for LPS: each policy is a law that records a breach, and each of the 8 traces under `sources/traces/` is a scenario. Choose a scenario and press **Run**: the breaches are on the timeline, at the step where each policy failed, and the comment above each scenario says what Ponens's own evaluator found on the same trace.

Ledger: 38 policies encoded, 1 kept as residue (formulas that Ponens's own parser cannot read, or that the translator does not cover: the ledger says which).

Under `sources/`, `policies.json` (the pack's policies as one file) and `traces/*.verdicts.json` (the output of `ponens trace check`) were made for this twin. The other files are copies from Ponens without changes.

Written by Logical English's Ponens translator from github.com/imandra-ai/ponens (commit 2f91978 2026-10-13, MIT licence; `sources/LICENSE`).
