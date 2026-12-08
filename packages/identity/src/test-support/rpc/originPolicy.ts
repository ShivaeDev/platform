import { Effect, Option } from "effect";
import { Headers, HttpServerRequest } from "effect/http";
import { HostClientAddress } from "@shivaedev/http/server/HostClientAddress.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { TrustedOriginsOptions } from "#server/origin.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import { resolveSession } from "#server/session.ts";
import { trustedOrigins } from "#server/trustedOrigins.ts";

export const originPolicy = storyKit({
	create: (): { options: TrustedOriginsOptions; trustedProxy: string | undefined } => ({
		options: { allow: [], missing: "reject", sameOrigin: true },
		trustedProxy: "10.0.0.2",
	}),
	name: "Session origin policy",
	stages: ["hosting", "configured"],
	verbs: (state, story) => ({
		call: Effect.fnUntraced(function* (headers: Readonly<Record<string, string>>, peer?: string, message: Readonly<Record<string, string>> = {}) {
			story.tell(`a signed-in caller reaches session resolution from ${peer ?? "an unknown peer"} with ${JSON.stringify(headers)}`);
			const request = HttpServerRequest.fromWeb(new Request("http://internal.test/rpc", { headers })).modify({
				remoteAddress: Option.fromNullishOr(peer),
			});
			return yield* resolveSession(Headers.fromInput(message), "Whoami").pipe(
				Effect.provideService(HttpServerRequest.HttpServerRequest, request),
				Effect.provideService(HostClientAddress, { trustedProxy: state.trustedProxy }),
				Effect.provideService(SessionPolicy, {
					origin: trustedOrigins(state.options),
					provider: { get: () => Effect.succeed(Option.some({ user: { id: "alice" } })) },
				}),
				Effect.as("accepted"),
				Effect.catchTag("Forbidden", () => Effect.succeed("Forbidden")),
			);
		}),
	}),
});

export function configuredOrigins(options: TrustedOriginsOptions) {
	return originPolicy.trait("configured", `the app configures ${JSON.stringify(options)}`, (state) => {
		state.options = options;
	});
}

export function hostTrustsNoProxy() {
	return originPolicy.trait("hosting", "the host trusts no proxy", (state) => {
		state.trustedProxy = undefined;
	});
}
