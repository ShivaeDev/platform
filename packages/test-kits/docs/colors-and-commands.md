# Colors and commands

Two small kits that few stories need.

## Theme colors

`unreadableColors(css, accents)` reads the theme of a stylesheet and lists each text that is too close in color to what it stands on, and each focus ring that is hard to see. A story asserts that nothing is on the list:

```ts
import { unreadableColors } from "@shivaedev/test-kits/theme/unreadableColors.ts";

expect(yield* unreadableColors(css, ["highlight"])).toStrictEqual([]);
```

An entry reads `light: card-foreground on card: 4.48:1 (requires 4.5:1)`. `accents` names text colors of your own beside those of the shadcn theme. The starter checks its themes in [`themes.spec.ts`](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/client/themes.spec.ts).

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
