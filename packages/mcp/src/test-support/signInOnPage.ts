import { createAuthClient } from "better-auth/client";
import { type Duration, Effect, Option, Redacted, Schema } from "effect";
import { TestClock } from "effect/testing";
import { vi } from "vitest";
import { accountClient } from "@shivaedev/identity/client/account.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import type { McpHost } from "#test/McpHost.ts";
import { pageFor } from "#test/signInClient.ts";

const nextPage = Schema.decodeUnknownOption(Schema.Struct({ url: Schema.String }));

// Somebody who is signed out stands on the app's sign-in page for a while, with the program's signed request in its address.
export const signInOnPage = Effect.fnUntraced(function* (host: McpHost, authorization: URL, password: string, stays: Duration.Input) {
	const page = yield* pageFor(host, authorization);
	yield* TestClock.adjust(stays);
	const visitor = yield* httpVisitor(host.baseUrl, { headers: { origin: host.pageOrigin } });
	const send = Effect.runPromiseWith(yield* Effect.context());
	vi.stubGlobal("location", page);
	yield* Effect.addFinalizer(() => Effect.sync(() => vi.unstubAllGlobals()));
	const account = accountClient(
		createAuthClient({ "baseURL": host.baseUrl, fetchOptions: { customFetchImpl: (input, init) => send(visitor.request(input.toString(), init)) } }),
	);
	return yield* account.signIn.run({ email: "ada@app.test", password: Redacted.make(password) }).pipe(
		Effect.match({
			onFailure: ({ code, message }) => `${code}: ${message}`,
			onSuccess: (answer) =>
				Option.match(nextPage(answer), {
					onNone: () => `signed in on ${page.pathname}`,
					onSome: ({ url }) => `signed in, on to ${new URL(url, host.baseUrl).pathname}`,
				}),
		}),
	);
}, Effect.scoped);
