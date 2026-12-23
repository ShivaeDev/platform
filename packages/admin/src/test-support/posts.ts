import { Effect } from "effect";
import type { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";

type Browser = Pick<Effect.Success<ReturnType<typeof httpVisitor>>, "request">;

export const posts = Effect.fnUntraced(function* (browser: Browser, path: string, body: object) {
	const response = yield* browser.request(`/api/auth/${path}`, {
		body: JSON.stringify(body),
		headers: { "content-type": "application/json" },
		method: "POST",
	});
	if (!response.ok) {
		return yield* Effect.die(`${path} answered HTTP ${response.status}`);
	}
});
