import { type Config, type Context, Effect, Layer } from "effect";
import { GitHub } from "#github/service.ts";
import { INVALID_PRIVATE_KEY, PKCS1_PRIVATE_KEY } from "#test/appFixture.ts";
import { PullRequest } from "#test/fixtures.ts";

const readPullRequest = Effect.flatMap(GitHub, (service) => service.read("/repos/acme/widgets/pulls/1")).pipe(
	Effect.flatMap((response) => response.decode(PullRequest)),
);

export function privateKeyVerbs<R>(
	background: (privateKey: string) => Layer.Layer<Context.Service.Identifier<typeof GitHub>, Config.ConfigError, R>,
	attempt: <A, E, R>(line: string, effect: Effect.Effect<A, E, R>) => Effect.Effect<A | string, never, R>,
) {
	return {
		buildWithInvalidKey: () =>
			attempt(
				"the background client Layer is built with an invalid private key",
				Layer.build(background(INVALID_PRIVATE_KEY)).pipe(Effect.as("built"), Effect.scoped),
			),
		readWithInvalidKey: () =>
			attempt("a client with an invalid private key reads pull request 1", readPullRequest.pipe(Effect.provide(background(INVALID_PRIVATE_KEY)))),
		readWithPkcs1Key: () =>
			attempt(
				"a client with the App key in GitHub's PKCS#1 PEM reads pull request 1",
				readPullRequest.pipe(Effect.provide(background(PKCS1_PRIVATE_KEY))),
			),
	};
}
