import { Data, Effect } from "effect";

// A browser refuses on a page without HTTPS or when the person did not allow it, so another try would fail too.
export class CopyRefused extends Data.TaggedError("CopyRefused")<{ readonly cause: unknown }> {
	override get message() {
		return "Could not copy. Select the text and copy it yourself.";
	}
}

export function copyText(text: string) {
	return Effect.tryPromise({ catch: (cause) => new CopyRefused({ cause }), try: () => navigator.clipboard.writeText(text) });
}
