# LPS over MCP: a world an agent can ask

*Kind: reference · Audience: developers · Status: current (2026-10-21: limits and keys)*

The LPS2 server speaks MCP, the [Model Context
Protocol](https://modelcontextprotocol.io) (`src/edges/lps_mcp.pl`), so that any MCP
client (Claude Desktop, Claude Code, opencode or another) can use an LPS (Logic
Production System) program. The client opens the program as a **world**, a running
copy of the program with its own state, and can then:

- Monitor that world.
- Ask if an action is permitted *before* it does the action.
- Look forward and see what will follow.
- Ask why something happened.

LPS gives something other than [Logical English over
MCP](https://le2.logicalcontracts.com/docs/user/api/mcp), and the two work together.
LE (Logical English) says *what follows from these facts*; LPS says *what happens
next, what is permitted now, and what must never become true*.

## Table of Contents

- [Why an agent wants this](#why-an-agent-wants-this)
- [Transports](#transports)
- [Client setup](#client-setup)
- [Worlds](#worlds)
- [Tools](#tools)
  - [Finding and opening](#finding-and-opening)
  - [The guardrail](#the-guardrail)
  - [Looking ahead](#looking-ahead)
  - [Reading the run](#reading-the-run)
- [Prompts](#prompts)
- [Resources](#resources)
- [Limits and keys](#limits-and-keys)
- [Protocol details](#protocol-details)
- [What this is not](#what-this-is-not)

## Why an agent wants this

An agent is a language model that acts for a person. When it must act in a world
that has rules, it has three problems that its training data cannot solve:

- The model does not know what is true now.
- The model cannot calculate correctly what follows from a sequence of actions.
- No rule can *stop* the model. A rule can only remind the model.

An LPS program solves all three. It is a machine that keeps a state, and changes
that state only as its rules (its laws) say:

| The agent's question | The tool | What answers it |
|---|---|---|
| What is true now? | `state`, `timeline` | the current state of the run, not a memory of the model |
| May I do this? | `propose_action`, `may` | the integrity constraints of the program, which the engine examines against the real state of the world |
| What happens if I do? | `simulate`, `what_would_violate`, `plan` | a run on a copy of the world |
| What just happened, and why? | `explain`, `changes`, `find_first` | the recorded trace, with the law and the line that caused each change |
| What do I still owe? | `obligations` | the goals that reactive rules made and that nothing has completed |

An integrity constraint is a rule that says what must never become true; a reactive
rule makes a goal when something happens; the engine is the part of LPS that runs
the program (see the [glossary](../reference/glossary.md)).

The guardrail is the most important part. `propose_action` does not ask the model to
be careful: it asks the engine, which replies with the constraint that refuses the
action and the conditions that make the constraint apply:

```json
{"action": "transfer(fariba, 500, bob)",
 "permitted": false,
 "refused_by": [{"reads": "never transfer(A,B,C) while balance(A,F) and F<B",
                 "because": "balance(fariba,90) and 90<500",
                 "at": "bank_transfer.le:33",
                 "refuses": "transfer(fariba,500,bob)"}],
 "note": "the world was not advanced"}
```

## Transports

There are two transports:

- **STDIO**: `./lps mcp` reads one JSON-RPC message on each line of standard input
  and writes one reply on each line of standard output. Run it from the top folder
  of the project, because the server finds the examples and documents through paths
  relative to that folder.
- **HTTP**: send `POST /mcp` to the IDE server (`./lps ide`, the LPS2 editor in a
  web browser), on port 3060 unless you change it, with one JSON-RPC message in each
  request. `GET /mcp` replies `405`, because this
  server does not send a stream of events to the client.

A server started with `LPS_TOKEN` accepts the token at the MCP endpoint either as
`Authorization: Bearer <token>` or as `?token=` on the URL. The `/lpsapi` operations
use a `token` field, but an MCP client has no place for that field.

The server can also open `.le` programs if a copy of Logical English is on the
machine (`LPS_LE2_LIB=<path to LogicalEnglish2>`). These programs are written in LE
for LPS, the form of LPS that people read and write, and they include the twins
migrated from Daml, Solidity and Drools programs. A twin is a program of another
system, written again in LE for LPS.

## Client setup

Claude Desktop, `claude_desktop_config.json`, with a local STDIO server:

```json
{
  "mcpServers": {
    "lps": { "command": "/path/to/lps2/lps", "args": ["mcp"] }
  }
}
```

Or, for a server that already runs, use `mcp-remote`:

```json
{
  "mcpServers": {
    "lps": { "command": "npx", "args": ["mcp-remote", "http://localhost:3060/mcp"] }
  }
}
```

Claude Code, from the top folder of the project:

```bash
claude mcp add lps -- ./lps mcp
claude mcp add lps -- npx mcp-remote http://localhost:3060/mcp
```

## Worlds

An MCP conversation is not a session, so the server gives each world a named handle.
A **world** is one of two things:

- **owned**: a session that this server made with `open_world`. The world moves
  forward when you call `observe`.
- **attached**: a handle that reads a *live* session that another person or program
  controls (`list_live`, `attach_live`). Each tool that reads works in the same way
  on an attached world. `observe` on an attached world sends the events to the
  controller of that session, and does not move the session forward itself.

Two rules apply to all tools:

1. **Asking changes nothing.** `propose_action`, `may`, `simulate`,
   `what_would_violate` and `plan` run on a copy: the cycle of the world is the same
   after the call as before it, and each reply says so.
2. **Acting is explicit.** Only `observe` moves an owned world forward.

A world is in the memory of the server that runs it, and its handle has a mark that
identifies that server (`w3-1de44f`). So a server refuses a handle from another
server instead of taking it for one of its own.

## Tools

### Finding and opening

| Tool | Arguments | Reply |
|---|---|---|
| `list_programs` | `match` | `{programs: [{name, title}]}`: the examples that come with LPS2, the LE-for-LPS programs, and the migrated twins |
| `open_world` | `program` \| `source` (+`syntax`), `run` | the handle, and all the data that is necessary to speak to the world |
| `list_worlds` | – | the worlds that this server has open |
| `world_status` | `world` | the cycle, the status, the number of fluents that are true, and what the engine refused |
| `close_world` | `world` | removes an owned world from memory |
| `list_live` / `attach_live` | – / `live` | the live sessions that run now, and a handle on one of them |

A fluent is a fact that can change from one cycle to the next. `open_world` is the
most important tool, because its reply gives the agent its whole vocabulary:

```json
{"world": "w1-1de44f", "cycle": 2, "status": "running",
 "vocabulary": {"events": ["temperature(A)", "set_target(A)", "window(A)"],
                "actions": ["heat(A)", "warn(A)"],
                "fluents": ["heating(A)", "target(A)", "temperature(A)", "window_state(A)"]},
 "constraints": [{"reads": "never heat(on) while window_state(open)",
                  "at": "thermostat.lps:46"}],
 "state": ["target(21)", "heating(off)", "window_state(shut)", "temperature(20)"]}
```

An agent that reads that reply cannot invent an event that the program does not
know, and it knows, before it starts, which rule will stop it.

### The guardrail

| Tool | Arguments | Reply |
|---|---|---|
| `propose_action` | `world`, `action`, `cycles` | `permitted`; `refused_by` (the constraint, its English reading, its line, and the conditions that are true); `why_not`; and, when the action is permitted, the `consequences` of the action |
| `may` | `world`, `candidates`, `limit` | one row for each action: permitted, refused, or *some instances*, with the names of the refused instances |

If you give `may` no candidates, it tests all the actions that the program declares.
An action can contain variables, and such an action comes back as `"permitted":
"some instances"`, with the instances that a constraint refuses: for example,
`heat(A)` is permitted, but `heat(on)` is not. That answer is more useful than "yes"
or "no".

The check evaluates the program's constraints once, with the action put into them,
on the real state of the world. It is not a run: nothing changes, and no cycle
passes. The answer is the same as the engine's when the action really occurs: if you
`observe` the action, the engine refuses it and names the same constraint.

### Looking ahead

| Tool | Arguments | Reply |
|---|---|---|
| `simulate` | `world`, `events` (`"term"` or `{event, after}`), `cycles` | the timeline of the copy, what happened in each cycle, what the engine refused, what broke a constraint, and the last state |
| `what_would_violate` | `world`, `candidates`, `cycles` | for each candidate: *refused by a constraint*, *leads to a violation*, or *nothing breaks* |
| `plan` | `world`, `cycles` | the actions that this world will do next if nothing else happens. For a program in planning mode, the plan that the planner found |

### Reading the run

| Tool | Arguments | Reply |
|---|---|---|
| `state` | `world`, `at`, `match` | what is true now, or at a past cycle |
| `observe` | `world`, `events`, `cycles` | **moves the world forward**; reports what changed, what the program did, and if a constraint refused the event |
| `timeline` | `world` | the intervals of each fluent, the events and composites in each cycle, and all that the engine refused. `events` has all that occurred. `actions` has the part of `events` that the program did itself. An event that is not in `actions` came from outside the program |
| `changes` | `world`, `cycle` | what was initiated, terminated and updated, each with the event that caused it and the line of the law. This is the *cause_of* question |
| `explain` | `world`, `question` \| `kind`+`what`+`at` | the five question forms, in English |
| `find_first` | `world`, `holds` \| `happened` | the first cycle where something was true or happened |
| `obligations` | `world` | the goals that are not complete |

`explain` accepts the engine's five question forms: `why(happened(A), T)`,
`why(holds(F), T)`, `why(stopped(F), T)`, `why_not(happened(A), T)`,
`why_not(holds(F), T)`.

## Prompts

The server offers two prompts:

| Prompt | Arguments | What it sets up |
|---|---|---|
| `act_within_the_rules` | `program` | open a world, use only its vocabulary, check with `propose_action` before an action, explain after the action, never say what the state is from memory |
| `watch_a_live_run` | `live` | attach to a session that runs, monitor it, give a warning about a problem that will occur soon, and do not control the session |

## Resources

The server offers two resources:

| URI | Content |
|---|---|
| `lps://docs/language` | the [LPS language reference](../reference/lps.md) |
| `lps://docs/le-for-lps` | [Logical English for LPS](../reference/le-for-lps.md) |

## Limits and keys

The public server, `lps2.logicalcontracts.com`, answers every client. It is a small
server, and the IDE uses it too, so it limits the calls of each client to give each
a fair share. A server that you start on your own computer does not limit calls from
that computer. The limits and the keys are the same as those of the Logical English
server, and one key is valid on both. The Logical English page [Logical English over
MCP](https://le2.logicalcontracts.com/docs/user/api/mcp#limits-and-keys) gives all
the details and the settings of a server.

| Client | Calls in a minute | Calls in a day | Longest program text in a call |
|---|---|---|---|
| A client without a key | 10 | 200 | 20,000 characters |
| A client with the key of a person | 30 | 2,000 | 200,000 characters |
| A client with the key of an event (for example, a lecture) | 60, for each session | the total of the event | 200,000 characters |
| A client with the key of a licence holder | 300 | 50,000 | 1,000,000 characters |

- `list_programs`, `list_worlds`, `list_live`, `world_status` and `close_world`
  count as one call; the other tools, which compile or run a program, count as three.
- A *session* starts when a client sends `initialize`. The reply gives the session
  identifier in the header `Mcp-Session-Id`. Without a key, the limit applies to
  each session, and all the sessions from one IP address have ten times that limit
  together.
- The program text in a call is the value of `source`.
- A tool call can run for at most 60 seconds, and at most four tool calls run at
  the same time.
- The same budget counts the programs that a client runs in the IDE (by their
  seconds) and the requests of the assistant that use the server's key.
- When the server refuses a call, the reply is a normal result, marked
  `isError: true`. Its text says which limit the call reached and how many seconds
  remain before the next call is accepted.

To use a key, send it in the header `Authorization: Bearer lc_...`. The key of a
licence holder also opens what the licence pays for, for example the private
examples. A server started with `LPS_TOKEN` uses that header for its own
token: on such a server, put the key in the address instead (`/mcp?key=...`).
To get a key, write to Logical Contracts.

## Protocol details

- `initialize` replies with the protocol version `2024-11-05`, the capabilities
  `tools`, `prompts` and `resources`, and the server name `LPS2 MCP Server`.
- The result of a tool is its JSON reply, in the text of one `text` content item. A reply that has an `error` field also sets `isError: true`.
- The server acts on a notification (a message with no `id`) but does not reply.
- An unknown method gives the JSON-RPC code `-32601`. A message with no method gives
  `-32600`. A tool that raises an exception gives `-32603`. A tool that cannot
  answer replies with `error` instead of failing the call, because an agent can read
  an error and act on it.
- When a model sends a tool name with unwanted text at the end
  (`observe<|channel|>…`), the server cuts the name at the `<`.

Tests: `tools/mcp_test.pl`
(`./myswipl.sh -q -g "consult('tools/mcp_test.pl')" -g "mcp_test:main" -t halt`).

## What this is not

- **Not a way to edit programs.** Here, MCP runs programs and asks them questions;
  the IDE assistant writes programs.
- **Not a way to decide who can come in.** The server examines program text that comes
  in a request (`open_world` with `source`) with the same sandbox rules as
  `/lpsapi`, which stop a program that does dangerous actions on the computer. The
  check is on unless `LPS_SANDBOX=0` declares the installation trusted, and the
  server refuses, with the reasons, a program that tries to use the computer outside
  LPS. The server does not check a program that comes with the server, and the
  command line does not check your own file, for the same reason. *Who* can open a
  world is another question, which `LPS_TOKEN` controls.
- **Not shared with the IDE's sessions.** A world that you open through MCP and a
  session that you open in the IDE are separate. They meet at one point only: a *live* session, which `attach_live` reads.
