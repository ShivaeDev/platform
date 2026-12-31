import { DateTime, Option, Schema } from "effect";
import type { Read } from "#ui/schema/Plan.ts";

export const TypedMoment = Schema.Struct({ date: Schema.String, time: Schema.String, zone: Schema.String });
export type TypedMoment = typeof TypedMoment.Type;

const isTypedMoment = Schema.is(TypedMoment);

export function isInstant(draft: unknown): draft is Date | DateTime.Utc {
	return draft instanceof Date || (DateTime.isDateTime(draft) && DateTime.isUtc(draft));
}

export function typedMoment(draft: unknown, zone: string): TypedMoment {
	const at = isInstant(draft) ? DateTime.makeZoned(draft, { timeZone: zone }) : Option.none();
	if (Option.isSome(at)) {
		const [date = "", time = ""] = DateTime.formatIsoZoned(at.value).split("T");
		return { date, time: time.slice(0, 5), zone };
	}
	return isTypedMoment(draft) ? draft : { date: "", time: "", zone };
}

export function instantOf({ date, time, zone }: TypedMoment, utc: boolean): ReturnType<Read> {
	if (date === "" || time === "") {
		return { wrong: date === "" ? "Pick a day" : "Pick a time" };
	}
	const at = DateTime.makeZoned(`${date}T${time}:00`, { adjustForTimeZone: true, disambiguation: "reject", timeZone: zone });
	return Option.match(at, {
		onNone: () => ({ wrong: "The clocks change then. Pick another time" }),
		onSome: (found) => ({ value: utc ? DateTime.toUtc(found) : DateTime.toDateUtc(found) }),
	});
}
