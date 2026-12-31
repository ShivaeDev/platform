# Notifications on Effect UI

The pages of an app that is drawn with Effect UI. What push needs at Google, at Apple and on your host stands in [Notifications](notifications.md) and is the same for both. With `push` handed to `startNative` the host hears of each phone by itself, so nothing is added to `sessionApp`; the app connects with `Phones` from `@shivaedev/push/generated/Phones.ts` as `connect({ phones: Phones })`.

## Tell the pages your kinds of news

Each kind is named once, under `news` in `definePush` on the server. Name your push below it, once, and the compiler knows the kinds on every page:

```ts
export const Push = definePush({
	news: { nudges: { label: "Nudges", message, startsOff: true }, weighIn: { label: "Weigh-in", message } },
	placeholder,
});

declare module "@shivaedev/push/Kind.ts" {
	interface Register {
		readonly push: typeof Push;
	}
}
```

The rows of the settings have the order and the labels of `news`. The host keeps what somebody chose under the name of the kind, so rename it in a migration too: `update push_choices set kind = 'new' where kind = 'old'`.

## Let people choose

Until the phone allows notifications, `NotificationSection` is one row: it asks, or after a no it opens the phone's settings. Then it has a row for each kind and one for the phone's settings. It shows nothing on the web, so the page needs no condition.

```ts
import { page } from "@shivaedev/client/ui/page.ts";
import { NotificationSection } from "@shivaedev/native/client/ui/NotificationSection.ts";
import { WeighInTime } from "#modules/weight/client/WeighInTime.ts";

export const RemindersPage = page("/settings/reminders", {
	title: "Reminders",
	view: (h, { title }) => h.main(h.h1(title), NotificationSection(h, { below: { weighIn: WeighInTime(h, {}) } })),
	who: "signedIn",
});
```

What stands `below` a kind belongs to it, such as its time. It is a component of yours that draws one row of the kit, such as a `ListRow` that opens a dialog, and it is there only while the kind arrives on this phone. For a line that explains a kind, write `detail` beside its `label` in `news`.

On an iPhone a kind is a list of "With sound", "Silent" and "Off", and a quiet one is a switch. On Android the phone's own settings turn each kind on and off. The section has a switch there only for a kind that starts off, that somebody chose in the app or that has something below it, and names the others in its last row.

## Offer a kind

`NotificationOffer` asks beside the thing itself, with your words. It is a card with two buttons, and it is gone once the person answered.

```ts
import { NotificationOffer } from "@shivaedev/native/client/ui/NotificationOffer.ts";

NotificationOffer(h, "Want a nudge when a day stays empty?", {
	description: "One short message a day at most.",
	kind: "nudges",
	yes: "Yes, nudge me",
});
```

`description` and `yes` may be missing. After a yes the phone asks its own question, so don't write "Allow". "No thanks" holds for this person on this phone. Space it with the `gap` of what is around it, because an answered offer leaves only an empty element. A kind that is on from the start arrives as soon as the person allows notifications anywhere, so an offer suits one that `startsOff`.

On a page for `"anybody"` put it in `checksSession`, and a visitor sees nothing: `checksSession(NotificationOffer(h, …))`.

## Let the phone ask

Where the page says by itself why, `AskForNotifications` lets the phone ask as soon as the page is open. It draws nothing.

```ts
import { AskForNotifications } from "@shivaedev/native/client/ui/AskForNotifications.ts";

h.main(h.h1(name), Messages(h, {}), AskForNotifications(h, { kind: "messages" }));
```

It asks once on each phone, and only for a kind that is on. Offer a kind that `startsOff`.

## Show whether anything arrives

`notificationsArrive` is true while this phone gets at least one kind. Name it among the `queries` of a `queryView`:

```ts
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { ListLink } from "@shivaedev/kit/ListLink.ts";
import { notificationsArrive } from "@shivaedev/native/client/ui/notificationsArrive.ts";

export const RemindersLink = queryView({
	name: "RemindersLink",
	queries: () => ({ arrive: notificationsArrive }),
	view: (h, { arrive }) => ListLink(h, "Reminders", { href: "/settings/reminders", value: arrive ? "On" : "Off" }),
});
```
