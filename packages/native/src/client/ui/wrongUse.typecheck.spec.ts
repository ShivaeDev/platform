import { Route } from "effect/ui";
import type { Html } from "effect/ui/html";
import { checksSession } from "@shivaedev/client/adapters/checksSession.ts";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { Phones } from "@shivaedev/push/generated/Phones.ts";
import { AskForNotifications } from "#client/ui/AskForNotifications.ts";
import { NotificationOffer } from "#client/ui/NotificationOffer.ts";
import { NotificationSection } from "#client/ui/NotificationSection.ts";
import type {} from "#test/shell/notes.ts";

// The kinds are the ones that the story's own push names in definePush.
export function kinds<M>(h: Html.H<M>) {
	return [
		NotificationSection(h, { below: { reminders: h.p("08:00") } }),
		// @ts-expect-error An offer says which kind of news it is about.
		NotificationOffer(h, "Hear of comments?", {}),
		// @ts-expect-error The push names no such kind.
		NotificationOffer(h, "Hear of comments?", { kind: "coments" }),
		// @ts-expect-error The push names no such kind.
		AskForNotifications(h, { kind: "coments" }),
		// @ts-expect-error The push names no such kind.
		NotificationSection(h, { below: { remindres: h.p("08:00") } }),
		// @ts-expect-error A row says which kind it belongs to.
		NotificationSection(h, { below: h.p("08:00") }),
		// @ts-expect-error The push names no such kind, although one beside it is right.
		NotificationSection(h, { below: { reminders: h.p("08:00"), tipps: h.p("Weekly") } }),
	];
}

const AppRoute = Route.union({ Missing: Route.make("/*"), Settings: Route.make("/settings"), SignIn: Route.make("/sign-in") });
const auth = makeAuth();
const { client } = connect({ phones: Phones });
const Missing = page("/*", { title: "Nothing here", view: (h) => h.h1("There is no page here"), who: "anybody" });
const SignIn = page("/sign-in", { title: "Sign in", view: (h) => h.h1("Sign in"), who: "signedOut" });

export const works = sessionApp(AppRoute, {
	auth,
	client,
	pages: { Missing, Settings: page("/settings", { title: "Settings", view: (h) => NotificationSection(h), who: "signedIn" }), SignIn },
});

export const forEverybody = sessionApp(AppRoute, {
	auth,
	client,
	pages: {
		Missing,
		Settings: page("/settings", {
			title: "Shared",
			view: (h) => checksSession(NotificationOffer(h, "Hear of comments?", { kind: "comments" })),
			who: "anybody",
		}),
		SignIn,
	},
});

export const withoutContract = sessionApp(AppRoute, {
	auth,
	// @ts-expect-error The app is not connected with the phones.
	client: connect({}).client,
	pages: { Missing, Settings: page("/settings", { title: "Settings", view: (h) => NotificationSection(h), who: "signedIn" }), SignIn },
});

export const forVisitors = sessionApp(AppRoute, {
	auth,
	client,
	// @ts-expect-error Nobody is signed in on this page.
	pages: { Missing, Settings: page("/settings", { title: "Settings", view: (h) => NotificationSection(h), who: "signedOut" }), SignIn },
});
