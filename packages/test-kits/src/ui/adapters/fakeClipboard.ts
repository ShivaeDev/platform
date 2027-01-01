import { Effect } from "effect";

// The clipboard of a browser. It takes what is still being made, as Safari needs it.
export const fakeClipboard = Effect.gen(function* () {
	const now = { copied: "", refuses: false };
	async function write([item]: readonly ClipboardItem[]) {
		if (now.refuses || item === undefined) {
			throw new DOMException("Write permission denied.", "NotAllowedError");
		}
		now.copied = await (await item.getType("text/plain")).text();
	}
	yield* Effect.acquireRelease(
		Effect.sync(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { write } })),
		() => Effect.sync(() => Reflect.deleteProperty(navigator, "clipboard")),
	);
	return now;
});
