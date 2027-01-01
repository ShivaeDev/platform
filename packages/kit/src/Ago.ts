import { DateTime, Duration, Effect, Option, Schema, Stream } from "effect";
import { Subscription, UiSchema, View } from "effect/ui";
import { Html } from "effect/ui/html";
import { standsAs } from "#adapters/standsAs.ts";
import { nameOf } from "#naming/nameOf.ts";

const MINUTE = Duration.toMillis("1 minute");
const HOUR = Duration.toMillis("1 hour");
const DAY = Duration.toMillis("1 day");
const Message = UiSchema.TaggedEnum({ Passed: { now: Schema.DateTimeUtc } });

function counted(count: number, unit: string) {
	return `${count} ${unit}${count === 1 ? "" : "s"} ago`;
}

// Days of the calendar, because what was 30 hours ago may be yesterday or the day before.
function daysBetween(at: DateTime.Utc, now: DateTime.Utc) {
	const [from, to] = [at, now].map((time) => DateTime.toEpochMillis(DateTime.startOf(DateTime.setZone(time, DateTime.zoneMakeLocal()), "day")));
	return Math.round(((to ?? 0) - (from ?? 0)) / DAY);
}

// After a week nobody counts any more, so the date stands there. A clock that runs behind the server's says "just now".
function wordsFor(at: DateTime.Utc, now: DateTime.Utc) {
	const passed = DateTime.toEpochMillis(now) - DateTime.toEpochMillis(at);
	if (passed < MINUTE) {
		return "just now";
	}
	if (passed < HOUR) {
		return counted(Math.floor(passed / MINUTE), "minute");
	}
	if (passed < DAY) {
		return counted(Math.floor(passed / HOUR), "hour");
	}
	const days = daysBetween(at, now);
	if (days > 7) {
		return DateTime.formatLocal(at, { dateStyle: "medium" });
	}
	return days === 1 ? "yesterday" : counted(days, "day");
}

const Told = Html.component({
	message: Message,
	model: Schema.NullOr(Schema.DateTimeUtc),
	name: "Ago",
	props: Schema.Struct({ at: Schema.DateTimeUtc }),
	restore: false,
}).make({
	init: () => null,
	subscriptions: () => [
		Subscription.make("minutes", "", () =>
			Stream.mapEffect(Stream.tick("1 minute"), () => Effect.map(DateTime.now, (now) => Message.Passed({ now }))),
		),
	],
	update: { Passed: (_, { now }) => now },
	view: (h, now) => View.text(now === null ? "" : wordsFor(h.props.at, now)),
});

export function Ago<M>(h: Html.H<M>, at: DateTime.DateTime | Date) {
	return Option.match(DateTime.make(at), {
		onNone: () => h.time(),
		onSome: (time) => {
			const datetime = DateTime.formatIso(time);
			const name = nameOf(h, { about: "", kind: "ago", said: "", words: datetime });
			return h.time
				.attrs({ datetime, title: DateTime.formatLocal(time, { dateStyle: "medium", timeStyle: "short" }) })
				.children(standsAs(h, Told(h, { props: { at: DateTime.toUtc(time) } }), name));
		},
	});
}
