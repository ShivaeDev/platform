import { DateTime } from "effect";
import type { Html } from "effect/ui/html";
import { timestampText } from "#client/timestampText.ts";

export function timestamp<M>(h: Html.H<M>, time: DateTime.DateTime) {
	return h.time.attr("datetime", DateTime.formatIso(time)).children(timestampText(time));
}
