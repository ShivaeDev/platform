import { Effect } from "effect";
import { BROWSER_TRACES_PATH } from "@shivaedev/contract/browserTraces.ts";
import { browserTraceExport } from "#test/app-host/browserTraceExport.ts";
import { corsResponse } from "#test/app-host/corsResponse.ts";
import { type HostState, io } from "#test/app-host/state.ts";

const REPORTS = {
	error: {
		body: JSON.stringify({ kind: "error", message: "Cannot open the note", url: "https://localhost/notes" }),
		path: "/_platform/errors",
	},
	trace: { body: browserTraceExport, path: BROWSER_TRACES_PATH },
};

export function pageReportVerbs(state: HostState, tell: (line: string) => void) {
	function send(report: keyof typeof REPORTS, origin: string, init: { readonly headers: Readonly<Record<string, string>> } & RequestInit) {
		const proxied = { "x-forwarded-host": "notes.example.com", "x-forwarded-proto": "https" };
		return io(() => fetch(`${state.url}${REPORTS[report].path}`, { ...init, headers: { ...proxied, ...init.headers, origin } })).pipe(
			Effect.map(corsResponse),
		);
	}
	return {
		pageAsksToPost: (report: keyof typeof REPORTS, origin: string) => {
			tell(`a browser asks, through the proxy, whether a page from ${origin} may post its ${report}`);
			return send(report, origin, {
				headers: { "access-control-request-headers": "content-type", "access-control-request-method": "POST" },
				method: "OPTIONS",
			});
		},
		pagePosts: (report: keyof typeof REPORTS, origin: string) => {
			tell(`a page from ${origin} posts its ${report} through the proxy`);
			return send(report, origin, { body: REPORTS[report].body, headers: { "content-type": "application/json" }, method: "POST" });
		},
	};
}
