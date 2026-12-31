import { Schema } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { AskForNotifications } from "#client/ui/AskForNotifications.ts";
import { NotificationOffer } from "#client/ui/NotificationOffer.ts";
import { NotificationSection } from "#client/ui/NotificationSection.ts";
import { notificationsArrive } from "#client/ui/notificationsArrive.ts";
import { newPassword } from "#test/shell/ui/newPassword.ts";
import { Reminders } from "#test/shell/ui/Reminders.ts";
import { ShellRoute } from "#test/shell/ui/Route.ts";

const NewsState = queryView({
	name: "NewsState",
	queries: () => ({ arrive: notificationsArrive }),
	view: (h, { arrive }) => h.p(`Notifications: ${arrive ? "On" : "Off"}`),
});

// Everybody wants to hear of an answer, so this page asks by itself.
export const ConversationPage = page("/conversation", {
	title: "Bob",
	view: (h, { title }) => h.main(h.h1(title), AskForNotifications(h, { kind: "reminders" }), NewsState(h, {})),
	who: "signedIn",
});

export const JoinPage = page("/join/:code", {
	search: { token: Schema.optional(Schema.String) },
	title: ({ params }) => `Join ${params.code}`,
	view: (h, { title }) => h.h1(title),
	who: "signedIn",
});

export const MissingPage = page("/*", { title: "There is no page here", view: (h, { title }) => h.h1(title), who: "anybody" });

export const RemindersPage = page("/reminders", {
	title: "Your reminders",
	view: (h, { title }) => h.main(h.h1(title), Reminders(h, {})),
	who: "signedIn",
});

export const SettingsPage = page("/settings", {
	title: "Settings",
	view: (h, { title }) =>
		h.main(
			h.h1(title),
			h.a.attr("href", ShellRoute.List.href()).children("Your notes"),
			NotificationOffer(h, "Hear it when somebody writes on your note?", { kind: "comments", yes: "Yes, tell me" }),
			NotificationSection(h),
			Button(h, "New password", { runs: send(newPassword, undefined) }),
		),
	who: "signedIn",
});
