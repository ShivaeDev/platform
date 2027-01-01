import { Clock, Duration, Effect, Schedule, Schema, Stream } from "effect";
import { Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { screenLock } from "#adapters/screenLock.ts";
import { Microphone } from "#recording/microphone.ts";

const SHOWN = 150;
// A microphone that somebody forgot fills no memory, and what it heard still fits into one request.
const LONGEST = Duration.toMillis("2 minutes");

const Message = UiSchema.TaggedEnum({ Cut: {}, Heard: { after: Schema.Number, level: Schema.Number } });

function clock(milliseconds: number) {
	const seconds = Math.floor(milliseconds / 1000);
	return `${Math.floor(seconds / 60)}:${`${seconds % 60}`.padStart(2, "0")}`;
}

// A page behind another one hears the timer less often, so the time comes from the clock. Nobody touches a phone while they speak, so its screen
// stays on: a phone that locks itself closes the microphone.
function levelsOf({ finish, level, wasCut }: Microphone) {
	return Stream.unwrap(
		Effect.gen(function* () {
			const since = yield* Clock.currentTimeMillis;
			yield* screenLock;
			return Stream.fromEffectSchedule(
				Effect.map(Clock.currentTimeMillis, (now) => ({ after: Math.min(now - since, LONGEST), level: level() })),
				Schedule.spaced("100 millis"),
			).pipe(
				Stream.takeWhile((heard) => heard.level !== undefined),
				Stream.takeUntil(({ after }) => after === LONGEST),
				Stream.tap(({ after }) => (after === LONGEST ? Effect.sync(finish) : Effect.void)),
				Stream.map(({ after, level: loud = 0 }) => Message.Heard({ after, level: loud })),
				Stream.concat(Stream.suspend(() => (wasCut() ? Stream.succeed(Message.Cut()) : Stream.empty))),
			);
		}),
	);
}

function endOf(after: number, cut: boolean) {
	if (cut) {
		return "The microphone was cut off. What it heard until then is here.";
	}
	return after === LONGEST ? "That was all it can take." : undefined;
}

export const Loudness = Html.component({
	message: Message,
	model: Schema.Struct({ after: Schema.Number, cut: Schema.Boolean, levels: Schema.Array(Schema.Number) }),
	name: "Loudness",
	props: Schema.Struct({ microphone: Schema.instanceOf(Microphone) }),
	restore: false,
}).make({
	init: () => ({ after: 0, cut: false, levels: [] }),
	subscriptions: ({ props }) => [Subscription.make("levels", "", () => levelsOf(props.microphone))],
	update: {
		Cut: ($) => $.evolve({ cut: true }),
		Heard: ($, { after, level }) => $.evolve({ after, levels: [...$.model.levels, level].slice(-SHOWN) }),
	},
	view: (h, { after, cut, levels }) => {
		const end = endOf(after, cut);
		const bars = levels.map((level, at) => {
			const height = Math.max(1.5, level * 28);
			return `M${SHOWN - levels.length + at + 0.5} ${16 - height / 2}v${height}`;
		});
		return h.div
			.class("kit-loudness")
			.children(
				h.time.attr("role", "timer").children(clock(after)),
				h.svg
					.attrs({ "aria-hidden": "true", preserveAspectRatio: "none", viewBox: `0 0 ${SHOWN} 32` })
					.children(h.path.attrs({ d: `M0 16H${SHOWN - levels.length}${bars.join("")}`, "vector-effect": "non-scaling-stroke" })),
				end !== undefined && h.span.class("kit-hint").attr("role", "status").children(end),
			);
	},
});
