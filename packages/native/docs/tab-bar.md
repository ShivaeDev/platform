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

Badges are red with white numbers, unless a theme also names `badge` and `badgeText`. Hand `tabBar` from `@shivaedev/native/client/parts/tabBar.ts` to `startNative` [like every part](../README.md#choose-optional-parts).

On pages of Effect UI that is all: the phone draws the `TabBar` of [`kit`](https://github.com/ShivaeDev/platform/blob/main/packages/kit/README.md#the-bottom-bar) that stands on the page, and the page's own is hidden meanwhile. A tap on the phone's tab presses the link or the button in the page.

### On pages of React

Put `TabBar` around the tabs your page already has:

```tsx
import { Link, useRouter } from "@tanstack/react-router";
import { TabBar } from "@shivaedev/native/client/TabBar.ts";
import { NotesIcon, TagsIcon } from "#client/icons.tsx";

const PATHS = { notes: "/", tags: "/tags" } as const;

export function AppTabs({ selected, unread }: { readonly selected: keyof typeof PATHS; readonly unread: number }) {
	const { navigate } = useRouter().options.context;
	return (
		<TabBar
			onSelect={(id) => navigate(PATHS[id])}
			selected={selected}
			tabs={[
				{ badge: unread, icon: <NotesIcon />, id: "notes", title: "Notes" },
				{ icon: <TagsIcon />, id: "tags", title: "Tags" },
			]}
		>
			<nav>
				<Link to={PATHS.notes}>Notes</Link>
				<Link to={PATHS.tags}>Tags</Link>
			</nav>
		</TabBar>
	);
}
```

Render it on each screen that belongs to a tab, or in their layout. A screen without it has no bar.

## Which tab is selected

With kit's `TabBar`, the tab with `aria-current` is selected, and a page that belongs to no tab keeps the one that the person came from. In React `selected` comes from the open route, so links and back move the bar too. When a tap does not change the route within half a second, because the app keeps the person on unsaved text for example, the bar goes back to the open route's tab. If your screens load longer than that, read `selected` from the router's location, which changes before the screen does.

A tap on the selected tab presses its link or calls `onSelect` too, so it leads from one note back to all notes. In React use this `navigate` there: `history.push` would add the same page again.

When a menu leads to another screen, close it when the open route has changed, not on the tap. Closed earlier, the old screen's bar comes back until the new screen has loaded.

## Leave room for the bar

Put `padding-bottom: var(--safe-bar-bottom)` on the content, which the `body` of an app from `create-app` already has, and use `--safe-bottom` in a dialog, because the bar hides while one is open. Do not read `env(safe-area-inset-bottom)` yourself, because from iOS 26 on it includes the bar.

A screen with `height: 100dvh` runs under the bar when its content is too tall, which happens first on a phone on its side. Give it `min-height: 100dvh` and `box-sizing: border-box`, or let one part inside it scroll, with `min-height: 0` and `overflow-y: auto`.

## Icons and badges

- **An icon is an `<svg>`** of `path`, `line`, `polyline`, `polygon`, `circle`, `ellipse` and `rect`, with its fill and stroke as attributes. Everything else is skipped, transforms and CSS included. The phone colors it.
- **A badge is a number, or `true` for a dot.** Use one kind in a bar: beside a number, a dot becomes an empty badge that covers a corner of the icon.
- **A badge may not be read aloud.** Say on the screen as well what it stands for.

## What differs between the systems

The bar looks like the phone's, not like your page. Android and iPhones before iOS 26 draw a capsule that floats over the page, in your colors. From iOS 26 on it is the system's own bar, which takes only `tint`, the badge colors and the page's theme.

After an update of this package, run `sync`: part of the bar's behavior is in the generated projects.
