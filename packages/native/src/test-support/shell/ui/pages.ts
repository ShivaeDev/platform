import { Schema } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { ShellRoute } from "#test/shell/ui/Route.ts";

export const JoinPage = page("/join/:code", {
	search: { token: Schema.optional(Schema.String) },
	title: ({ params }) => `Join ${params.code}`,
	view: (h, { title }) => h.h1(title),
	who: "signedIn",
});

export const MissingPage = page("/*", { title: "There is no page here", view: (h, { title }) => h.h1(title), who: "anybody" });

export const SettingsPage = page("/settings", {
	title: "Settings",
	view: (h, { title }) => h.main(h.h1(title), h.a.attr("href", ShellRoute.List.href()).children("Your notes")),
	who: "signedIn",
});
