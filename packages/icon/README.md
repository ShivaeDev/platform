# @shivaedev/icon

The icons of [Lucide](https://lucide.dev/icons) for [Effect UI](https://effect.website). Each has a module of its own, so your app ships only the ones it draws.

```ts
import { TrashIcon } from "@shivaedev/icon/TrashIcon.ts";

h.button.on("click", Message.ClickedDelete()).children(TrashIcon(h), "Delete");
```

Lucide's `trash` is `TrashIcon`, and `arrow-up-right` is `ArrowUpRightIcon`. An icon is an `<svg>` builder like any other, so size it and color it as you do the rest of your page. It starts at 24 pixels and in the color of the text around it:

```ts
TrashIcon(h).class("size-4 text-red-700");
```

## Say what an icon means

A screen reader skips an icon, because the words beside it say the same. Where there are no words, name the button:

```ts
h.button.attr("aria-label", "Delete").children(TrashIcon(h));
```

An icon that stands alone and is not in a button takes the name itself:

```ts
CheckIcon(h).attrs({ "aria-hidden": undefined, "aria-label": "Saved", role: "img" });
```

## Install

```sh
pnpm add @shivaedev/icon effect
```

The icons are Lucide's work, under the licenses in [LUCIDE-LICENSE](https://github.com/ShivaeDev/platform/blob/main/packages/icon/LUCIDE-LICENSE).
