import { Effect, Layer } from "effect";
import { McpServer } from "effect/ai";
import { hasPermission } from "@shivaedev/access/permission.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { DuplicateRegistration } from "#DuplicateRegistration.ts";
import type { AnyAudience, Audience } from "#server/routes.ts";

type Claims = Map<string, string>;

function audienceName({ permission }: AnyAudience, index: number) {
	return `audience ${index + 1} (${permission === undefined ? "every signed-in caller" : `${permission.name} ${permission.strength}`})`;
}

function claim(claims: Claims, audience: string, kind: DuplicateRegistration["kind"], name: string) {
	const first = claims.get(`${kind} ${name}`);
	if (first !== undefined) {
		return Effect.die(new DuplicateRegistration({ first, kind, name, second: audience }));
	}
	claims.set(`${kind} ${name}`, audience);
	return Effect.void;
}

// Effect's registry lets a later registration with the same name replace an earlier one, which would silently hide one audience's tool behind another's visibility.
function claimingServer(claims: Claims, audience: string) {
	return Layer.effect(
		McpServer.McpServer,
		Effect.map(McpServer.McpServer, (server) => ({
			...server,
			addPrompt: (options) => Effect.andThen(claim(claims, audience, "prompt", options.prompt.name), server.addPrompt(options)),
			addResource: (options) => Effect.andThen(claim(claims, audience, "resource", options.resource.uri), server.addResource(options)),
			addResourceTemplate: (options) =>
				Effect.andThen(claim(claims, audience, "resource template", options.template.uriTemplate), server.addResourceTemplate(options)),
			addTool: (options) => Effect.andThen(claim(claims, audience, "tool", options.tool.name), server.addTool(options)),
		})),
	);
}

function registrations<E, R>(claims: Claims) {
	return (audience: Audience<E, R>, index: number) => {
		const tools = audience.tools.pipe(Layer.provide(claimingServer(claims, audienceName(audience, index))));
		const { permission } = audience;
		if (permission === undefined) {
			return tools;
		}
		const permitted = McpServer.visibility(() => Effect.map(SessionUser, (user) => hasPermission(user.permissions, permission)));
		return tools.pipe(Layer.provide(permitted.layer));
	};
}

// The name claims are made per build, so one value built into two hosts never collides with itself.
export function mergedAudiences<E, R>(audiences: readonly Audience<E, R>[]) {
	return Layer.unwrap(Effect.sync(() => Layer.mergeAll(Layer.empty, ...audiences.map(registrations(new Map())))));
}

export function audienceTools<TAudience extends AnyAudience>(
	audiences: readonly TAudience[],
): ReturnType<typeof mergedAudiences<Layer.Error<TAudience["tools"]>, Layer.Services<TAudience["tools"]>>>;
export function audienceTools(audiences: readonly AnyAudience[]) {
	return mergedAudiences(audiences);
}
