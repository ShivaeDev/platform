import { DateTime } from "effect";
import { createElement } from "react";
import { timestampText } from "#client/timestampText.ts";

export function Timestamp({ className, time }: { readonly className?: string; readonly time: DateTime.DateTime }) {
	return createElement("time", { className, dateTime: DateTime.formatIso(time) }, timestampText(time));
}
