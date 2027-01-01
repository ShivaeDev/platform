import type { Html } from "effect/ui/html";
import { JANITOR_COMES_AFTER_SECONDS } from "#modules/chalk/janitor.ts";

const SITE = "https://github.com/ShivaeDev/platform/tree/main/examples/website";
const MINUTES = JANITOR_COMES_AFTER_SECONDS / 60;

const STEPS = [
	{
		file: "client/easel.ts",
		title: "You see your own line at once",
		words: "It is painted on a canvas before the server knows of it. Every half second the new points go out over one WebSocket.",
	},
	{
		file: "modules/chalk/server/Draw.ts",
		title: "Each half second is one transaction",
		words: `The points and a job that runs in ${MINUTES} minutes are saved together in PostgreSQL. There is no Redis and no separate queue.`,
	},
	{
		file: "client/wallOf.ts",
		title: "Everybody else just reads",
		words: "The page is a few live queries. A save names what it changed, and the server runs those queries again for everybody who has them open.",
	},
	{
		file: "modules/chalk/server/jobs.ts",
		title: "The janitor is a job",
		words: "It takes one piece in its own transaction. If the server restarts in the middle, the pieces wait and then go.",
	},
	{
		file: "modules/chalk/server/takesToken.ts",
		title: "Nobody can flood it",
		words: "Each save eats a slice of your tokens, in the same transaction. An empty bucket throws the chalk away and queues nothing.",
	},
	{
		file: "modules/chalk/server/Wipe.ts",
		title: "The wiper changes no line",
		words: "Only its path is saved. Each browser takes the chalk away under it, so eight seconds of wiping are about 30 kB for who watches.",
	},
] as const;

// For those who want to know. Everybody else sees one line that they can leave alone.
export function hints<M>(h: Html.H<M>) {
	return h.details
		.class("hints")
		.children(
			h.summary("How does this work?"),
			h.ol.children(
				STEPS.map(({ file, title, words }) =>
					h.li
						.key(file)
						.children(
							h.strong(title),
							h.p(words),
							h.a.attrs({ href: `${SITE}/src/${file}`, rel: "noopener", target: "_blank" }).children(file.split("/").at(-1) ?? file),
						),
				),
			),
			h.p
				.class("all")
				.children("All of it is one small app. ", h.a.attrs({ href: SITE, rel: "noopener", target: "_blank" }).children("Read the whole code")),
		);
}
