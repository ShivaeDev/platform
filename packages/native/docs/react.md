# Native on React

For an app that is still drawn with React. What is not here is the same as in [the guide](https://github.com/ShivaeDev/platform/tree/main/packages/native#readme) and in [Notifications](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/notifications.md).

## Start the app on the phone

`src/client/startPhone.tsx` is the phone's entry:

```tsx
import { startNative } from "@shivaedev/native/client/startNative.ts";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { startClient } from "@shivaedev/react/client/start.ts";
import { App } from "#client/App.tsx";
import { nativeApp } from "#nativeApp.ts";

export function startPhone() {
	return startNative(nativeApp, ({ credential }) => startClient(<App auth={makeAuth({ credential })} />));
}
```

`src/client/main.tsx` chooses between phone and web. Keep the `import()` inside the condition, or the website ships the phone's code too:

```tsx
import { startWithRetry } from "@shivaedev/react/client/startWithRetry.ts";

const start = Effect.gen(function* () {
	if (import.meta.env.MODE === "native") {
		const { startPhone } = yield* Effect.promise(() => import("#client/startPhone.tsx"));
		return yield* startWithRetry(startPhone());
	}
	startClient(<App auth={makeAuth()} />);
});

void Effect.runPromise(start);
```

When the phone's storage does not answer, `startWithRetry` shows a button to try again. For a screen of your own, pass a component as its second argument. It gets `retry` and `retrying`.

The landing page that an installed app never shows is the route at `/` with `staticData: { marketing: true }`.

## Tap and share

`lightTap()` from `@shivaedev/native/client/lightTap.ts` is the light tap of the `haptics` part. `share` runs in an atom:

```tsx
import * as Atom from "effect/reactivity/Atom";
import { canShare, share } from "@shivaedev/native/client/share.ts";

const shareInvite = Atom.fn<string>()((url) => share({ text: "Join my notes", url }));
```

## Tell your host which phone it is

Add `phonesModule` to the list in `src/client/modules.ts`. Without it nobody gets a notification:

```ts
import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
import { phonesModule } from "@shivaedev/native/client/phonesModule.ts";
import { adminScreens } from "#generated/client/adminScreens.ts";
import { modules } from "#generated/client/modules.ts";

export const appModules = [...modules, phonesModule, adminApp({ screens: adminScreens })] as const;
```

## Let people choose

Put `<NotificationSection />` from `@shivaedev/native/client/NotificationSection.ts` on the page with the account's settings. For a list of your own, use the rows one by one. `kind` is the key in `definePush`:

```tsx
import { NotificationRow } from "@shivaedev/native/client/NotificationRow.ts";
import { NotificationSettingsRow } from "@shivaedev/native/client/NotificationSettingsRow.ts";
import { SettingsGroup } from "@shivaedev/react/client/settingsRows.ts";

export function Reminders() {
	return (
		<SettingsGroup>
			<NotificationRow kind="reminders" />
			<NotificationSettingsRow />
		</SettingsGroup>
	);
}
```

To ask beside the thing itself, draw your own question with `useNotificationOffer`. Somebody who declined is never offered this kind again:

```tsx
import { useNotificationOffer } from "@shivaedev/native/client/useNotificationOffer.ts";

export function ReminderOffer() {
	const offer = useNotificationOffer("reminders");
	if (offer === undefined) {
		return null;
	}
	return (
		<section aria-label="Notifications">
			<p>Want a reminder when a plant needs water?</p>
			<button disabled={offer.pending} onClick={offer.accept} type="button">
				Yes
			</button>
			<button disabled={offer.pending} onClick={offer.decline} type="button">
				No thanks
			</button>
		</section>
	);
}
```

For a screen of your own, `pushPermission` from `@shivaedev/native/client/pushPermission.ts` is an atom with this phone's status, `useAction(askForPush)` from the same file lets the phone ask, and `useAction(openPhoneSettings)` from `@shivaedev/native/client/phoneSettings.ts` opens the phone's settings.

## Draw the tab bar

Put `TabBar` around the tabs your page already has, on each screen that belongs to a tab or in their layout:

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

- **Take `selected` from the router's location**, which changes before the screen does. A tap that changes no route within half a second takes the bar back to the open route's tab.
- **Use this `navigate` for a tap**, because a tap on the selected tab calls `onSelect` too, and `history.push` would add the same page again.
- **Close a menu that leads to another screen when the route has changed**, not on the tap, or the old screen's bar comes back until the new screen has loaded.
