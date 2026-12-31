# @shivaedev/chart

You are changing how people read numbers in every app on Effect UI, and in apps of strangers who use nothing else of Platform. A chart is right when somebody sees at a glance what happened and can then find out the value of each row, with whatever they hold in their hand or listen with.

The ideal is one short call that names the rows, what each is called and what to draw. An app that needs a chart of its own kind draws SVG itself; a chart here covers what several apps draw.

When goals conflict, they win in this order:

1. **It doesn't mislead.** Bars and areas start at zero, a smooth line never goes beyond its values, and a color stays with its series when another is put away.
2. **Everybody can read the values.** Whatever the pointer shows, the slider says.
3. **It needs only Effect.** Nothing here imports another package of ours.
4. **The app says it once.** `words` and `x` serve the axis, the tip and the screen reader alike.

Nothing measures the page. Lines and areas are SVG in a square of 1,000 units that stretches to its box, with strokes that don't stretch and dots that are lines without length. Bars, names, grid and tip are HTML placed in percent, and the names of the values decide how wide the axis is. So a chart is right in the first paint, also when a server renders it, and resizing it costs nothing.

`chartFrame` holds what all charts share, and each chart adds its drawing. `ChartBehavior` knows which row is marked and which series are put away, and nothing about the rows themselves.

happy-dom lays nothing out: look at a change in a real browser, at 390 and 1280 pixels, light and dark. `ChartsPage.ts` draws every kind.
