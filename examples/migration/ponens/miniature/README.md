# Approval before deploy — a miniature twin of one Ponens policy

One policy of Ponens's gallery, `approval_before_deploy` (`G(Deploy → P UserApproval)`), as a program of Logical English for LPS, with two traces of three actions each as its scenarios. It is the small example of the guide [Ponens policies and LPS](/docs/user/integrations/ponens).

- `deploy_without_approval`: the agent runs the tests, asks the user, and deploys with no approval. Ponens fails the policy at action 3, and the twin records the breach at step 3.
- `deploy_after_approval`: the agent asks, the user approves, the agent deploys. Ponens passes the policy, and the twin records no breach.

`sources/policies/approval_before_deploy.json` is the gallery's file without changes, and `sources/LICENSE` is Ponens's licence (MIT). The two traces under `sources/traces/` were written for this example (they are valid traces at Ponens's trace format 1.15). `sources/policies.json` (the policy as `ponens trace check --policy-file` reads it) and the `.verdicts.json` files (the output of `ponens trace check --json`, Ponens at commit 2f91978 of 13 October 2026, run on 8 December 2026) were made for this twin.

This program was written by a translator. It is provided "as is", without warranty of any kind; the disclaimer at the top of `miniature.le` applies.
