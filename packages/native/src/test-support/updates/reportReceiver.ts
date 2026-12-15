import { type FakeHttpRequest, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";

const ERRORS = "/_platform/errors";

function cors({ headers }: FakeHttpRequest) {
	return { "access-control-allow-headers": "authorization, content-type", "access-control-allow-origin": headers.origin ?? "" };
}

// The host's error log, which takes a report from the phone's page while `takes` says so.
export function reportReceiver(takes: () => boolean) {
	return fakeHttpService({
		routes: {
			preflight: { method: "OPTIONS", path: ERRORS, reply: (request) => ({ headers: cors(request), status: 204 }) },
			report: { method: "POST", path: ERRORS, reply: (request) => ({ headers: cors(request), status: takes() ? 202 : 401 }) },
		},
	});
}
