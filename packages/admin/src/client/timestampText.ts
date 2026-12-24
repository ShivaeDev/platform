import { DateTime } from "effect";

export function timestampText(time: DateTime.DateTime): string {
	return DateTime.formatLocal(time, { dateStyle: "medium", timeStyle: "short" });
}
