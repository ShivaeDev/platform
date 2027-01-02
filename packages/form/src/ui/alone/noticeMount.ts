import { Effect, Layer } from "effect";
import { BrowserHost } from "effect/ui/html";
import { NoticeCorner } from "@shivaedev/client/ui/noticeCorner.ts";

// The corner with notices, at the end of the page that the browser shows.
export const noticeMount = Layer.unwrap(
	Effect.gen(function* () {
		if (typeof document === "undefined") {
			return Layer.empty;
		}
		const place = yield* Effect.acquireRelease(
			Effect.sync(() => document.body.appendChild(document.createElement("div"))),
			(made) => Effect.sync(() => made.remove()),
		);
		return BrowserHost.mount(NoticeCorner, {}, place, { head: false, key: "form-notices" });
	}),
);
