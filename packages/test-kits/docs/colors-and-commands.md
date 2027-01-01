# Colors and commands

Two small kits that few stories need.

## Theme colors

`themeStory(stylesheet)` is the whole story kit for a theme. `unreadableColors` lists each text that is too close in color to what it stands on, and each focus ring that is hard to see:

```ts
import { expect } from "vitest";
import { themeStory } from "@shivaedev/test-kits/theme/adapters/story.ts";

const theme = themeStory(new URL("./main.css", import.meta.url));

theme.it("every text color and focus ring of the theme is readable in light and dark", [], function* ({ unreadableColors }) {
	expect(yield* unreadableColors(["highlight"])).toStrictEqual([]);
});
```

An entry reads `light: card-foreground on card: 4.48:1 (requires 4.5:1)`. Its argument names text colors of your own beside those of the shadcn theme. For a pair that only your app draws, `contrast("dark", "success", "primary/0.1 over card")` gives the ratio; text needs 4.5 and a large mark 3.

It reads the tokens in the stylesheet, declared as `--card: light-dark(#ffffff, #171717);`. A color that a component sets itself is not checked.

## Commands for stand-in spawners

A story about code that starts programs can put a stub on its `PATH`, or let it start another program. Give the code a spawner that rewrites each command and passes it on:

```ts
import { ChildProcessSpawner } from "effect/process";
import { rewriteCommand } from "@shivaedev/test-kits/process/commands.ts";

const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
const stubbed = ChildProcessSpawner.make((command) => spawner.spawn(rewriteCommand(command, { env: { PATH: stubs } })));
```

`{ command, args }` instead of `env` starts something else, such as a Node program that stays open until the story interrupts it.
