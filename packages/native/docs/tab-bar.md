# The phone's tab bar

With the `tabBar` part the phone draws the tabs, and the page draws none. In a browser, and while the phone's bar does not answer, the page's own tabs show.

The part's plugin needs the iOS 27.1 SDK, so an iPhone app with it compiles only with Xcode 27.1 or later.

## Set it up

Name all three colors for both themes, because Android draws a white bar without them:

```ts
parts: {
	tabBar: {
		dark: { background: "#161b22", inactive: "#8b949e", tint: "#4ade80" },
		light: { background: "#ffffff", inactive: "#57606a", tint: "#15803d" },
	},
},
```

Badges are red with white numbers, unless a theme also names `badge` and `badgeText`. Hand `tabBar` from `@shivaedev/native/client/parts/tabBar.ts` to `startNative` [like every part](https://github.com/ShivaeDev/platform/tree/main/packages/native#choose-optional-parts).

That is all: the phone draws the `TabBar` of [`kit`](https://github.com/ShivaeDev/platform/blob/main/packages/kit/docs/phone.md#the-bottom-bar) that stands on the page, and the page's own is hidden meanwhile. A tap on the phone's tab presses the link or the button in the page. The tab with `aria-current` is selected, and a page that belongs to no tab keeps the one that the person came from.

On pages of React, [draw the bar with `native`'s own `TabBar`](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/react.md#draw-the-tab-bar).

## Leave room for the bar

The content needs `padding-bottom: var(--safe-bar-bottom)`, which the `body` of an app from `create-app` already has. A dialog takes `--safe-bottom`, because the bar hides while one is open. Do not read `env(safe-area-inset-bottom)` yourself, because from iOS 26 on it includes the bar.

A screen with `height: 100dvh` runs under the bar when its content is too tall. Give it `min-height: 100dvh` and `box-sizing: border-box`, or let one part inside it scroll, with `min-height: 0` and `overflow-y: auto`.

## Icons and badges

- **An icon is an `<svg>`** of `path`, `line`, `polyline`, `polygon`, `circle`, `ellipse` and `rect`, with its fill and stroke as attributes. Everything else is skipped, transforms and CSS included. The phone colors it.
- **A badge is a number, or `true` for a dot.** Use one kind in a bar: beside a number, a dot becomes an empty badge that covers a corner of the icon.
- **A badge may not be read aloud.** Say on the screen as well what it stands for.

## What differs between the systems

The bar looks like the phone's, not like your page. Android and iPhones before iOS 26 draw a capsule that floats over the page, in your colors. From iOS 26 on it is the system's own bar, which takes only `tint`, the badge colors and the page's theme.
