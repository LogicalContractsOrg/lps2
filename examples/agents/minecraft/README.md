# Minecraft — an LPS2 agent in a world it does not control

A bot in a Minecraft world. A small JavaScript program moves the bot, and an
LPS session decides what the bot should do: flee when hurt, hunt when hungry,
craft a tool. The world runs on your own machine, and no Minecraft account
is needed.

## Start here
Each program is written twice: as a Logical English document (`.le`), and in
LPS's older syntax (`.lps`). The two say the same thing and run alike.

- Hungry ([Logical English](hungry.le), [older syntax](hungry.lps)): hunger
  makes the bot hunt, and a constraint stops it from attacking while it is
  hurt.
- Safety ([Logical English](safety.le), [older syntax](safety.lps)): goals
  that interrupt whatever the bot is doing when its health drops.
- Crafting ([Logical English](crafting.le), [older syntax](craft.lps)): the
  planner finds the steps from a tree to a wooden pickaxe. `crafting.lps` is
  not a third program: it holds the picture of the inventory for
  `crafting.le`, because a picture has no Logical English form.

## Try this
1. Open [Crafting](crafting.le) and press **Run**. On the **Timeline**, the
   actions come one per cycle: walk to the tree, cut it down, make planks,
   sticks, and the pickaxe.
2. Open [Hungry](hungry.le) and press **Run**. The bot sees a cow and is
   hungry, but it never attacks: it has 4 health points out of 20, and the
   constraint refuses the attack. The run ends there, in failure, because the
   rule asks for the attack in that same cycle.
3. Right-click the timeline and ask `why_not(happened(attack(cow)), 4)`. The
   answer names the constraint and the health value that blocked the attack.
4. In the scenario list next to **Run**, select `healthy` and press **Run**
   again. Nothing hurts the bot in this scenario, and it attacks the cow.
5. To watch the bot in a world, follow *Running it without buying Minecraft* in [Details](DETAILS.md):
   `npm install`, then `node demo.mjs --program safety.le`. The server must
   have Logical English (`LPS_LE2_LIB`) to read a `.le` document;
   `--program safety.lps` needs nothing else.

## More
- [Details](DETAILS.md): how the two parts divide the work, how to run the
  world and the viewer, and what to do when the bot prints nothing.
- [Mineflayer](https://github.com/PrismarineJS/mineflayer), the library the bot
  is written with.
