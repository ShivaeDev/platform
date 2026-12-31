import { Effect, Schema } from "effect";
import { Head, Route } from "effect/ui";
import { Html, HtmlHead } from "effect/ui/html";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { makeAuth } from "#adapters/makeAuth.ts";
import { connect } from "#ui/connect.ts";
import { anybody, marketing, type Page, signedIn, signedOut, visitorsSee } from "#ui/pages.ts";
import { prerenderApp } from "#ui/prerenderApp.ts";
import { sessionApp } from "#ui/sessionApp.ts";

const AppRoute = Route.union({
	About: Route.make("/about"),
	Home: Route.make("/"),
	Missing: Route.make("/*"),
	Reset: Route.make("/reset/:token", { params: { token: Schema.String } }),
	SignIn: Route.make("/sign-in"),
});
const About = Html.component({ message: Schema.Never, model: Schema.Null, name: "About" }).make({
	head: () => [Head.title("Salt & pepper"), HtmlHead.meta({ content: "Who we are", name: "description" })],
	init: () => null,
	update: ($) => $.model,
	view: (h) => h.h1("About us"),
});
const Unwritten = Html.component({ message: Schema.Never, model: Schema.Null, name: "Unwritten" }).make({
	init: () => null,
	update: ($) => $.model,
	view: () => Effect.runSync(Effect.die(new Error("This page is not written yet"))),
});

function built(about: Page<unknown>) {
	return prerenderApp(
		sessionApp(AppRoute, {
			auth: makeAuth(),
			client: connect({}).client,
			pages: {
				About: about,
				Home: visitorsSee(
					signedIn((h) => h.h1("Your things")),
					marketing((h) => h.h1("Things for everybody")),
				),
				Missing: anybody((h) => h.h1("There is no page here")),
				Reset: signedOut((h) => h.h1("Choose a new password")),
				SignIn: signedOut((h) => h.h1("Sign in")),
			},
		}),
	);
}

export const websiteBuild = storyKit({
	create: () => Effect.succeed({}),
	name: "a website",
	stages: [],
	verbs: () => ({
		theBuild: {
			stopsAtAnUnwrittenPage: () => Effect.map(Effect.flip(built(marketing((h) => Unwritten(h, {})))), ({ message }) => message),
			writes: () =>
				Effect.map(built(marketing((h) => About(h, {}))), (pages) =>
					pages.map(({ body, kind, path, share }) => ({ heading: /<h1>(?<words>[^<]*)/u.exec(body)?.groups?.words, kind, path, share })),
				),
		},
	}),
});
