# @shivaedev/kit

You are changing the controls that every app on Effect UI is made of. An app that adopts them should look exactly as it did with the starter's React components, and lose nothing that a keyboard, a finger or a screen reader could do before.

The ideal is a function that takes `h` and returns the builder of the element a person uses. Effect UI's own kit has the behavior of the harder ones, so read it first and add only the look.

When goals conflict, they win in this order:

1. **Everybody can use it.** Each control has a name, its state and its error in the accessibility tree, and the type refuses a control without its words. Prefer the native element: it brings the phone's own picker and keyboard.
2. **The builder stays the builder.** The caller chains onto the element itself, so a frame around it goes into `.forward`. An option that repeats an attribute is a second way to say it.
3. **It needs only Effect.** Somebody who uses nothing else of Platform can use this, so nothing here imports another package of ours but `icon`. Forms, sessions and notices give their parts to these controls from outside.
4. **It ships what is used.** One control is one module.

The looks live in `kit.css`, in Tailwind's `components` layer, so an app's own class wins without merging. They read the state from the element, such as `:checked` or `[aria-invalid]`, and dark mode from `color-scheme` through `light-dark()`. A page without Tailwind has no reset, so a look sets the margin, border and font that it relies on.

`MenuBehavior` is Effect's menu with what every page would write around it: whether it is open, and Android's back, which Effect's own menu leaves to the page behind it. `TooltipBehavior` is Effect's tooltip with whether it is open.

The stories draw three pages, `OrderPage.ts` for the controls, `NotesPage.ts` for what opens above a page and `ListPage.ts` for what stands there while nothing else does, and run them as a person does. happy-dom draws nothing: look at a change of `kit.css` in a real browser, at 390 and 1280 pixels, light and dark, with Tailwind and without.
