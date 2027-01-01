# LPS2 documentation

| Folder | What | Published |
|---|---|---|
| [`user/`](user/) | the user documentation: tutorials, the IDE guide, references, overviews. [`user/nav.json`](user/nav.json) is its table of contents, from which the IDE's Help menu, the start page's Documentation list are built | yes, at `/docs/user/…` |
| [`dev/`](dev/) | the LE2↔LPS2 interface, the selection semantics, the IDE's design record, the two deployments, telemetry, the generated conformance reports | no |
| [`project/`](project/) | the plan of record, plans, user reviews, the demo video's script, historical documents | no |

The viewer's shared script, `ui/static/docs-extras.js` (identical in LE2 and LPS2:
keep the copies equal), gives every document three things. **Search**:
`/docs/search?q=…` searches the documents of `nav.json`, section by section,
deterministically; a document not in `nav.json` is not searched. **Links to
the other IDE**: write them as `https://lps2.logicalcontracts.com/docs/user/…`
(from LE2) or `https://le2.logicalcontracts.com/docs/user/…` (from LPS2); the
viewer rewrites them to wherever the other IDE is (le2.DOMAIN ↔ lps2.DOMAIN; on
localhost ports 3000 ↔ 3060; `?peer=<origin>` overrides). **Diagrams**:
`mermaid` code blocks are drawn with the local `mermaid.min.js`, and their
`click` links are rewritten the same way.

Every document (but the generated conformance reports) says under its title
what kind of document it is, for whom, and whether it is current.

## How documents are written

The writing rule for this repository is the one in LE2's `docs/README.md`,
section "How documents are written" (https://github.com/LogicalContractsOrg/LogicalEnglish2/blob/main/docs/README.md#how-documents-are-written;
in a checkout side by side, `/work/docs/README.md`). It is kept in that one
place; do not copy it here. It sets the reader per kind of document (a
tutorial for a newcomer, a migration guide for an expert in the other
system, a reference for someone looking one thing up), asks for plain adult
prose with pronouns that have a clear antecedent, numbers that say what they
count, examples taken from files, each thing said once, and numbered steps
for procedures.

Three of its guidelines were added on 1 January 2027, and apply here to new
text and to any page that is being revised:

- **Connected sentences.** A sentence starts with an idea that the reader
  already has, often the one that ended the sentence before, and ends with the
  new one. Short sentences with one idea each are not a goal, because they
  leave the reader to work out the connections.
- **One small vocabulary.** Each thing has one name, within a document and
  across documents. An elegant rewording makes the reader look for a
  difference that is not there.
- **Few verbs that bring things to life.** *The table shows* is natural, but a
  format that *refuses* or numbers that *tell a story* are not.

In LPS2 the glossary that section mentions is
[`user/reference/glossary.md`](user/reference/glossary.md), and the names of
LPS's own ideas (fluent, event, action, reactive rule) are what the documents
teach. The migration guides here (`user/integrations/`) follow the shape of a
migration guide given there, with "… and LPS" in the title.

## The documents

- **User:** [Learning LPS](user/tutorials/lps-tutorial.md), [how a program runs](user/tutorials/how-lps-runs.md), [LPS for Inform users](user/tutorials/inform-users.md), [using the IDE](user/guide/ide.md), [Logical English for LPS in other languages](user/guide/languages.md), [language reference](user/reference/lps.md), [Logical English for LPS](user/reference/le-for-lps.md), [glossary](user/reference/glossary.md), [Introducing LPS2](user/overview/introducing-lps2.md) and its technical companion [LPS2 in detail](user/overview/introducing-lps2-technical.md), [a two-page summary](user/overview/abstract.md), [a short history](user/history.md), [the privacy notice of the hosted sites](user/privacy.md); other systems: [the map](user/integrations/index.md), [the Migration Gallery](user/integrations/gallery.md), [PDDL](user/integrations/pddl.md), [Drools](user/integrations/drools.md), [Inform 7](user/integrations/inform-7.md), [Solidity](user/integrations/solidity.md), [Daml](user/integrations/daml.md), [L4](user/integrations/l4.md), [Ponens](user/integrations/ponens.md); for agents: [LPS over MCP](user/api/mcp.md).
- **Developer:** [the LE2↔LPS2 interface](dev/le-lps-interface.md), [selection spec](dev/semantics/selection-spec.md), [IDE design record](dev/ide-design.md), [deploy](dev/deploy.md) (the container, on fly.io) and [deploy as a static site](dev/deploy-vercel.md) (the WebAssembly build: the IDE in the browser, on Vercel), [telemetry](dev/telemetry.md), [conformance reports](dev/conformance/).
- **Project:** [the plan of record](project/plan-of-record.md) (its Status section is where project status lives), [plans](project/plans/), [reviews](project/reviews/), [videos](project/videos/), [historical](project/historical/).

`le-for-lps.md` and `le-lps-interface.md` are LPS2's; LE2 links to them instead of keeping copies.
`dev/conformance/*.md` are generated (`conformance/runner.pl`): do not edit them by hand.
The assistant reads `user/reference/lps.md` by path (`src/edges/lps_assistant.pl`).
`vibeCodingNotes.md` is private notes, not served and not in the image.
