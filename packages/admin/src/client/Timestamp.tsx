import { DateTime } from "effect";
import { timestampText } from "#client/timestampText.ts";

export function Timestamp({ className, time }: { readonly className?: string; readonly time: DateTime.DateTime }) {
	return (
		<time className={className} dateTime={DateTime.formatIso(time)}>
			{timestampText(time)}
		</time>
	);
}
