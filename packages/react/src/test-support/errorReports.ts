import { Effect } from "effect";

export interface ErrorReport {
	readonly kind: string;
	readonly message: string;
	readonly url: string;
}

// The app posts browser errors to a relative route, which jsdom's fetch cannot reach, so the story answers it in place and keeps what the server would read.
export function recordErrorReports(reports: ErrorReport[]) {
	return Effect.acquireRelease(
		Effect.sync(() => {
			const fetcher = globalThis.fetch;
			globalThis.fetch = (input, init) => {
				if (String(input) !== "/_platform/errors") {
					return fetcher(input, init);
				}
				const { kind, message, url } = JSON.parse(String(init?.body));
				reports.push({ kind, message, url });
				return Promise.resolve(new Response(null, { status: 202 }));
			};
			return fetcher;
		}),
		(fetcher) =>
			Effect.sync(() => {
				globalThis.fetch = fetcher;
			}),
	);
}
