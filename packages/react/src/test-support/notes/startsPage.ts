import { Effect } from "effect";
import { findNewerPage } from "@shivaedev/contract/newerPage.ts";
import type { Host } from "#test/notes/openHost.ts";

// A browser asks the host for the page and holds the script it names. The script does nothing here, because the kit renders the app itself.
export const startsPage = Effect.fnUntraced(function* ({ url }: Host, onReload: () => void) {
	findNewerPage(undefined);
	const page = yield* Effect.promise(() => fetch(url).then((answer) => answer.text()));
	const { head } = new DOMParser().parseFromString(page, "text/html");
	yield* Effect.acquireRelease(
		Effect.sync(() => {
			for (const old of document.head.querySelectorAll("script")) {
				old.remove();
			}
			const script = document.importNode(head.querySelector("script") ?? document.createElement("script"), true);
			document.head.append(script);
			return script;
		}),
		(script) => Effect.sync(() => script.remove()),
	);
	yield* Effect.acquireRelease(
		Effect.sync(() => Object.defineProperty(window.location, "reload", { configurable: true, value: onReload })),
		() => Effect.sync(() => Reflect.deleteProperty(window.location, "reload")),
	);
});
