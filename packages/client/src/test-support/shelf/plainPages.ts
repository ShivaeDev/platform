import { Schema } from "effect";
import { Memo } from "#test/shelf/Memo.ts";
import { Returning, ShelfRoute, Words } from "#test/shelf/Route.ts";
import { page } from "#ui/page.ts";

export const plainPages = {
	AboutPage: page("/about", { prerendered: true, title: "About us", view: (h, { title }) => h.main(h.h1(title)), who: "anybody" }),
	DayPage: page("/days/:day", {
		params: { day: Schema.DateFromString },
		title: ({ params }) => `Read on ${params.day.toISOString().slice(0, 10)}`,
		view: (h, { title }) => h.main(h.h1(title)),
		who: "signedIn",
	}),
	FilePage: page("/files/*", {
		title: ({ params }) => params["*"],
		view: (h, { title }) => h.main(h.h1(title), h.a.attr("href", "/api/files/tea.pdf").children("Save it")),
		who: "signedIn",
	}),
	JoinPage: page("/join/:code", { title: ({ params }) => `Join with ${params.code}`, view: (h, { title }) => h.main(h.h1(title)), who: "invited" }),
	MemoPage: page("/memo", { title: "Memo", view: (h, { title }) => h.main(h.h1(title), Memo(h, {})), who: "signedIn" }),
	MissingPage: page("/*", { title: "Page not found", view: (h, { title }) => h.main(h.h1(title)), who: "anybody" }),
	SignInPage: page("/sign-in", {
		search: Returning,
		title: "Sign in",
		view: (h, { title }) => h.main(h.h1(title)),
		who: "signedOut",
	}),
	SignUpPage: page("/sign-up", {
		search: Returning,
		title: "Sign up",
		view: (h, { search, title }) => h.main(h.h1(title), h.a.attr("href", ShelfRoute.SignInPage.href({ search })).children("I have an account")),
		who: "signedOut",
	}),
	WelcomePage: page("/", {
		search: { filter: Words },
		title: "Books for everybody",
		view: (h, { title }) => h.main(h.h1(title)),
		who: "anybody",
	}),
};
