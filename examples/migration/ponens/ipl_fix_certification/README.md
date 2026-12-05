# FIX Certification with IPL

Best practice for certifying a counterparty against a venue's FIX specification using IPL — formalize the Rules of Engagement as an IPL model, generate the certification cases by region decomposition, certify in Simulator or Proxy mode, and monitor for drift — as computable policies over the certification trace.

The 12 policies of the Ponens pack `ipl-fix-certification`, as a program of Logical English for LPS: each policy is a law that records a breach, and each of the 8 traces under `sources/traces/` is a scenario. Choose a scenario and press **Run**: the breaches are on the timeline, at the step where each policy failed, and the comment above each scenario says what Ponens's own evaluator found on the same trace.

Ledger: 12 policies encoded, 0 kept as residue (formulas that Ponens's own parser cannot read, or that the translator does not cover: the ledger says which).

The source that the pack names: Imandra Connectivity / IPL — Imandra Protocol Language for formalizing FIX Rules of Engagement (https://www.imandra.ai/connectivity, https://ipl.dev).

Under `sources/`, `policies.json` (the pack's policies as one file) and `traces/*.verdicts.json` (the output of `ponens trace check`) were made for this twin. The other files are copies from Ponens without changes.

Written by Logical English's Ponens translator from github.com/imandra-ai/ponens (commit 2f91978 2026-10-13, MIT licence; `sources/LICENSE`).
