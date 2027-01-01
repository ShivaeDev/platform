# @shivaedev/kit

You are changing the controls that every app on Effect UI is made of. An app that adopts them should look exactly as it did with the starter's React components, and lose nothing that a keyboard, a finger or a screen reader could do before.

The ideal is one rule for all of them, `Control(h, words, options, contents)`, and an app that writes only what is its own: the words, and what a press does. Asking first, waiting, failing, opening, closing and the way back of the focus are the kit's. Effect UI's own kit has the behavior of the harder parts, so read it first.

When goals conflict, they win in this order:

1. **Everybody can use it.** Each control has a name, its state and its error in the accessibility tree, and the type refuses a control without its words. Prefer the native element: it brings the phone's own picker and keyboard.
2. **A mistake doesn't compile.** `wrongUse.typecheck.spec.ts` lists what is refused, such as a question that may be `undefined`, because then the press would run at once, or a press that runs and also opens. Nothing checks this again while the page runs.
3. **The control is the element.** It returns its `<button>` or its box, and the page chains onto that what Effect UI has. An option that repeats an attribute is a second way to say it.
4. **It needs only Effect.** Somebody who uses nothing else of Platform can use this, so nothing here imports another package of ours but `icon`. Forms, sessions and notices give their parts to these controls from outside.

## Where a control remembers

A function that draws keeps nothing, so whatever opens, asks or runs stands in a `Holder`, a component of Effect that no page sees. `holding/step.ts` says what it does next, for every state and every event.

A `Holder` has to stay with its own row when rows come, go and change places, and no page says which is which. `naming/` works it out: the words of a control, the ids in what it sends and what stands beside it make its name, and `likeness.ts` recognizes it when one of them changes. What a press runs is kept as it was pressed, so a wrong guess never sends something else. An open panel shows what is there now, so there it rather closes than guesses. What stands in a row of `SortableList` carries that row's id, through `inRow.ts`. A name counts once each time a control is drawn: a caller that turns one builder into a node twice makes two controls of it.

`adapters/` holds what Effect UI and the types don't offer. `trusted` is the one place that gives a value a type nobody checks, for what goes into the `Holder` and comes back.

## Looks

They live in `kit.css`, in Tailwind's `components` layer, so an app's own class wins without merging. They read the state from the element, such as `:checked` or `[aria-invalid]`, and dark mode from `color-scheme` through `light-dark()`. A page without Tailwind has no reset, so a look sets the margin, border and font that it relies on. What opens from a row still stands inside that row, so a look for everything in a list or a row has to leave out what is in a `[role$="dialog"]`.

happy-dom draws nothing: look at a change of `kit.css` in a real browser, at 390 and 1280 pixels, light and dark, with Tailwind and without.

## Stories

`drawnStory` draws a small page of the story's own and lets things happen elsewhere while a person uses it. `usesStory` holds real pieces of our apps: change those first when you try another way to write a control, because they show what it costs an app.
