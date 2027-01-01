import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import { Bucket } from "#client/bucket.ts";
import { creature, JANITOR } from "#client/creature/creature.ts";
import { numbers } from "#client/numbers.ts";
import { sheetOf } from "#client/sheetOf.ts";
import { crawlersOf } from "#client/tunnel/crawlersOf.ts";
import { hints } from "#client/tunnel/hints.ts";
import { paints } from "#client/tunnel/paints.ts";
import { Heard, wallNow } from "#client/wallNow.ts";

const Message = UiSchema.TaggedEnum({ PressedRush: {} });

// Where the chalk goes: everything that anybody saves falls in here and crawls to the janitor, each piece by itself.
export const Tunnel = Html.component({
	message: Message,
	model: Schema.Struct({ rushes: Schema.Int }),
	name: "Tunnel",
	props: Schema.Struct({
		ahead: Schema.Number,
		bucket: Bucket,
		made: Schema.Array(Schema.Number),
		tookMs: Schema.NullOr(Schema.Number),
		wall: Heard,
	}),
}).make({
	init: () => ({ rushes: 0 }),
	update: { PressedRush: ($) => $.evolve({ rushes: (rushes) => rushes + 1 }) },
	view: (h, { rushes }) => {
		const { ahead, bucket, made, tookMs, wall } = h.props;
		const notes = wallNow(wall);
		const crawlers = crawlersOf(notes, made);
		const taken = notes.reduce((sum, { stage, swept = 0 }) => sum + swept + (stage === "swept" ? 1 : 0), 0);
		const statements = Math.max(0, ...wall.answers.map((answer) => answer.statements));
		return h.div.class("content").children(
			sheetOf(h, "tunnel-words").children(
				h.h2("It all gets swept."),
				h.p.class("then").children("Every half second of a line crawls down here by itself, and goes 15 minutes after it was drawn."),
			),
			sheetOf(h, "tunnel-stage").children(made.length === 0 && h.span.class("try").children("draw here and watch it fall")),
			h.div.class("dug").children(
				h.canvas
					.attrs({ "aria-label": `${crawlers.length} pieces of chalk crawl through a tunnel to the janitor`, role: "img" })
					.onMount(paints({ ahead, crawlers, rushes })),
				h.div
					.key(`${taken}`)
					.class("janitor", taken > 0 && "sweeps")
					.children(creature(h, JANITOR, { holding: "wiper", how: crawlers.length === 0 ? "asleep" : "rests" })),
			),
			h.div.class("below").children(
				Button(h, "See 15 minutes in 9 seconds", { disabled: crawlers.length === 0, variant: "outline" })
					.class("rush")
					.on("click", Message.PressedRush()),
				numbers(h, { notes, own: bucket, rubs: wall.rubs.length, statements, tookMs }),
				hints(h),
			),
		);
	},
});
