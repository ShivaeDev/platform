import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { staticFiles } from "#test/app-host/staticFiles.ts";
import { host } from "#test/app-host/story.ts";

host.it(
	"under a mount prefix, documents are never cached or framed, fingerprinted assets are immutable and other assets revalidate",
	[staticFiles({ prefix: "/app" })],
	function* ({ request }) {
		const document = yield* request("/app/sign-in?next=home", { headers: { accept: "text/html" } });

		expect(document.status).toBe(HttpStatus.fromLiteral("OK"));
		expect(document.headers.get("cache-control")).toBe("no-store");
		expect(document.headers.get("content-security-policy")).toBe("frame-ancestors 'none'");
		expect(document.headers.get("x-frame-options")).toBe("DENY");

		const fingerprinted = yield* request("/app/assets/app-a1b2c3d4.js");

		expect(fingerprinted.status).toBe(HttpStatus.fromLiteral("OK"));
		expect(fingerprinted.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
		expect(fingerprinted.headers.get("x-frame-options")).toBeNull();

		const unversioned = yield* request("/app/service-worker.js");

		expect(unversioned.status).toBe(HttpStatus.fromLiteral("OK"));
		expect(unversioned.headers.get("cache-control")).toBe("no-cache");
	},
);
