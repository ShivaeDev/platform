import { Effect } from "effect";

export interface PageAnswer {
	readonly path: string;
	readonly status: number | "network error";
}

// The page's own fetch names its origin, which Node's does not.
export function visit(answers: Promise<PageAnswer>[], url: string) {
	return Effect.acquireRelease(
		Effect.sync(() => {
			const previous = { fetch: globalThis.fetch, url: window.location.href };
			window.location.href = url;
			globalThis.fetch = (input, init) => {
				const request = window.fetch(input, init);
				const path = new URL(String(input), window.location.href).pathname;
				answers.push(
					request.then(
						({ status }) => ({ path, status }),
						() => ({ path, status: "network error" }),
					),
				);
				return request;
			};
			return previous;
		}),
		(previous) =>
			Effect.sync(() => {
				globalThis.fetch = previous.fetch;
				window.location.href = previous.url;
			}),
	);
}
