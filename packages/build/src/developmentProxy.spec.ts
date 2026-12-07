import { expect } from "vitest";
import { development, OUTSIDE_MODULE } from "#test/development.ts";

for (const path of ["/health?probe=dev", "/api/auth/session", "/rpc", "/_platform/otlp/v1/traces"]) {
	development.it(
		`Vite forwards ${path} to the application host with its path and the Host header the browser sent to Vite`,
		[],
		function* ({ hostReceived, requests, viteHost }) {
			yield* requests(path);

			const received = yield* hostReceived();
			const host = yield* viteHost();
			expect(received).toStrictEqual({ host, path });
		},
	);
}

development.it("Vite refuses a module that a plugin resolves to a file outside the application", [], function* ({ answered, requests }) {
	yield* requests(`/@id/${OUTSIDE_MODULE}`);

	expect(yield* answered()).toStrictEqual({ body: "", status: 404 });
});
