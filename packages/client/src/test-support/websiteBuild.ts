import { Effect, Schema } from "effect";
import { Route } from "effect/ui";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { makeAuth } from "#adapters/makeAuth.ts";
import { livelyPage } from "#test/livelyPage.ts";
import { connect } from "#ui/connect.ts";
import { page } from "#ui/page.ts";
import { prerenderApp } from "#ui/prerenderApp.ts";
import { sessionApp } from "#ui/sessionApp.ts";

const AppRoute = Route.union({
	About: Route.make("/about"),
	Home: Route.make("/"),
	Join: Route.make("/join/:code", { params: { code: Schema.String } }),
	Missing: Route.make("/*"),
	Reset: Route.make("/reset/:token", { params: { token: Schema.String } }),
	SignIn: Route.make("/sign-in"),
	Welcome: Route.make("/"),
});
const About = page("/about", {
	description: "Who we are",
	prerendered: true,
	title: "Salt & pepper",
	view: (h) => h.h1("About us"),
	who: "anybody",
});
const Unwritten = page("/about", {
	prerendered: true,
	title: "About us",
	view: () => Effect.runSync(Effect.die(new Error("This page is not written yet"))),
	who: "anybody",
});

function built(about: typeof About | typeof livelyPage) {
	return prerenderApp(
		sessionApp(AppRoute, {
			auth: makeAuth(),
			client: connect({}).client,
			pages: {
				About: about,
				Home: page("/", { title: "Your things", view: (h) => h.h1("Your things"), who: "signedIn" }),
				Join: page("/join/:code", {
					linkPreview: { description: "Open the link to join.", title: "You are invited" },
					title: "Invitation",
					view: (h, { params }) => h.h1(`Join with ${params.code}`),
					who: "signedIn",
				}),
				Missing: page("/*", { title: "Nothing here", view: (h) => h.h1("There is no page here"), who: "anybody" }),
				Reset: page("/reset/:token", { title: "Choose a new password", view: (h) => h.h1("Choose a new password"), who: "signedOut" }),
				SignIn: page("/sign-in", { title: "Sign in", view: (h) => h.h1("Sign in"), who: "signedOut" }),
				Welcome: page("/", {
					linkPreview: { title: "What do we watch tonight?" },
					prerendered: true,
					title: "Things for everybody",
					view: (h) => h.h1("Things for everybody"),
					who: "anybody",
				}),
			},
		}),
		{
			picture: (h, { description, title }) =>
				h.div
					.class("size-full")
					.attr("style", "background-color: teal; background-image: url(data:image/png;base64,AA==)")
					.children(
						h.svg.attr("viewBox", "0 0 24 24").children(h.circle.attr("r", "9")),
						h.img.attrs({ alt: "", src: "/mark.png" }),
						h.b(title),
						description ?? "",
					),
		},
	);
}

export const websiteBuild = storyKit({
	create: () => Effect.succeed({}),
	name: "a website",
	stages: [],
	verbs: () => ({
		theBuild: {
			drawsPicture: () =>
				Effect.flatMap(
					built(About),
					([first]) => first?.share?.draws?.({ description: "Who we are", title: "Salt & pepper" }) ?? Effect.succeed(undefined),
				),
			previews: () =>
				Effect.map(built(About), (pages) =>
					pages.flatMap(({ body, head, kind, path }) => {
						const tags = head.match(/<meta[^>]*property[^>]*>/gu);
						return tags === null ? [] : [{ body: body !== undefined, kind, path, tags }];
					}),
				),
			stopsAtAnUnwrittenPage: () => Effect.map(Effect.flip(built(Unwritten)), ({ message }) => message),
			writes: () =>
				Effect.map(built(About), (pages) =>
					pages.map(({ body, kind, path, share: { draws: _, ...share } = {} }) => ({
						heading: /<h1>(?<words>[^<]*)/u.exec(body ?? "")?.groups?.words,
						kind,
						path,
						share,
					})),
				),
			writesLivelyPage: () =>
				Effect.map(built(livelyPage), (pages) =>
					[...(/<main>.*<\/main>/su.exec(pages[0]?.body ?? "")?.[0] ?? "").matchAll(/>(?<words>[^<>]+)</gu)].map(({ groups }) => groups?.words),
				),
		},
	}),
});
