# @shivaedev/chat

You are changing how people write to an agent or to each other in every app on Effect UI, and in apps of strangers who use nothing else of Platform. Agents write these screens without an editor, so what counts is how a chat reads in the app, whether the first try compiles, and whether the first line of an error names the fix. How much code it takes here doesn't count.

The ideal is that an app says who the person talks to and how a tool's answer looks. Streaming, stopping, trying again, waiting, failing, keeping words, scrolling and reading aloud follow by themselves.

When goals conflict, they win in this order:

1. **What somebody wrote arrives once or is still in the field.** A message keeps its id until it is known that it arrived, and other words or other photos are another message. No reload, sign-out, lost answer or change of the conversation breaks that. `keepingWords.dom.spec.ts` ends with somebody who does all of it at random.
2. **A model and its tools are strangers.** What they write is drawn as Markdown without pictures or HTML, a link names its site, and a call that does not fit its schema never reaches a drawing.
3. **A mistake doesn't compile.** Some types never fit and are named like the repair, because TypeScript prints them in the first line. `wrongUse.typecheck.spec.ts` keeps them. Each option of a function has its own type for the services it needs, or TypeScript takes those of the first one for all.
4. **It needs only Effect and `kit`.** Words that are not sent go to Effect's own `KeyValueStore`, which `sessionApp` of `client` provides. Without one they last as long as the page.

`agent.ts` makes the conversation, which lives in the registry of the person and not on a page. In `talk/`, `steps.ts` and `heard.ts` go from one state to the next and run nothing; `everyOrder.unit.spec.ts` tries every order. `answering.ts` is what runs. `composer/` is the field and `draft/` what it keeps. `chat/` draws a conversation, also the one of an agent.

A word arrives many times a second. Only the paragraph it stands in is drawn again: everything before it is the same object as before, and `reader.ts` and `piecesOf.ts` see to that.

Every message is on the page, up to a hundred beyond what shows, because find in page and a screen reader know only what is there. A message that nobody has seen counts as very short: with a tall guess the list shrinks under the finger of somebody who reads back, and the browser puts them at the end again.

happy-dom lays nothing out: look at a change in a real browser, at 390 and 1280 pixels, light and dark, while an answer streams in.
