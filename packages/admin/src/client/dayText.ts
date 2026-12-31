import { DateTime, Option } from "effect";

export function dayText(day: string) {
	return Option.match(DateTime.make(day), {
		onNone: () => day,
		onSome: (time) => DateTime.formatUtc(time, { day: "numeric", month: "short" }),
	});
}
