import type { Html } from "effect/ui/html";
import { NOTE_LIFETIME_SECONDS } from "#modules/chalk/noteLifetime.ts";

const SOURCE_URL = "https://github.com/ShivaeDev/platform/tree/main/examples/website";
const LIFETIME_MINUTES = NOTE_LIFETIME_SECONDS / 60;

const HINTS = [
	{
		explanation: "It is painted on a canvas before the server knows of it. Every half second the new points go out over one WebSocket.",
		file: "client/drawingLayer.ts",
		title: "You see your own line at once",
	},
	{
		explanation: `The points and a job that runs in ${LIFETIME_MINUTES} minutes are saved together in PostgreSQL. There is no Redis and no separate queue.`,
		file: "modules/chalk/server/DrawLines.ts",
		title: "Each half second is one transaction",
	},
	{
		explanation:
			"The page is a few live queries. A save names what it changed, and the server runs those queries again for everybody who has them open.",
		file: "client/withBoardData.ts",
		title: "Everybody else just reads",
	},
	{
		explanation: "It takes one piece in its own transaction. If the server restarts in the middle, the pieces wait and then go.",
		file: "modules/chalk/server/jobs.ts",
		title: "The janitor is a job",
	},
	{
		explanation: "Each save costs a slice of your tokens. An empty bucket throws the chalk away and queues nothing.",
		file: "modules/chalk/server/countAgainstRateLimit.ts",
		title: "Nobody can flood it",
	},
	{
		explanation: "Only its path is saved. Each browser takes the chalk away under it, so eight seconds of wiping are about 30 kB for who watches.",
		file: "modules/chalk/server/Wipe.ts",
		title: "The wiper changes no line",
	},
] as const;

// The closed "How does this work?" at the end of the page, for developers: how the chalkboard is built, each step with a link to its file on GitHub.
export function technicalHints<M>(h: Html.H<M>) {
	return h.details
		.class("technical-hints")
		.children(
			h.summary("How does this work?"),
			h.ol.children(
				HINTS.map(({ explanation, file, title }) =>
					h.li
						.key(file)
						.children(
							h.strong(title),
							h.p(explanation),
							h.a.attrs({ href: `${SOURCE_URL}/src/${file}`, rel: "noopener", target: "_blank" }).children(file.split("/").at(-1) ?? file),
						),
				),
			),
			h.p
				.class("whole-code")
				.children("All of it is one small app. ", h.a.attrs({ href: SOURCE_URL, rel: "noopener", target: "_blank" }).children("Read the whole code")),
		);
}
