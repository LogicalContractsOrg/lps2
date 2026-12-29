# Kowalski's book — the chapters on time, agents and the event calculus

Twelve examples from Robert Kowalski's book *Computational Logic and Human
Thinking* (Cambridge University Press, 2011): the chapters in which an agent
acts over time. Each is a document in Logical English for LPS, written from
the book's own sentences.

## Start here
- [The London Underground notice](underground.le): the book's first
  example. A notice, read as goals and rules, drives a passenger, a driver
  and a train.
- [The fox and the crow](fox_crow.le): the fox gets the cheese by praising
  the crow. In the second scenario, the crow is wise.
- [The runaway trolley](trolley.le): a moral constraint that stops an
  action.
- [The Mars explorer](mars_explorer.le): the book's four rules and its map,
  with the book's run as the result.

## Try this
1. Open [the Underground notice](underground.le) and press **Run**. On the
   **Timeline**, a fire breaks out, I press the button and the driver stops
   the train.
2. In the list next to **Run**, choose the scenario `between stations` and
   run again. The train now continues to the next station and stops there.
3. Choose `no emergency`. The button is pressed without a reason, and the
   program refuses it: the driver is never alerted.
4. Open [the trolley](trolley.le) and press **Run**. Mary diverts the train.
   Ask in the **why not** box:
   `why_not(happened(throws_in_front_of_the_train(bob,john)), 2)`. The answer
   gives the constraint that forbids it, and the reason: John threatens
   nobody.
5. Choose the scenario `threatening john` and run again. Now Bob throws John.

## More
- [Details](DETAILS.md): the chapter and the idea of each program, and which
  examples of the book LPS cannot express, and why.
- [Logical English for LPS](/docs/user/reference/le-for-lps): the language of
  these documents.
