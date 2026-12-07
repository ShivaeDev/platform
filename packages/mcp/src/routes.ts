import { Effect, Layer } from "effect";
import { McpProtocol, McpServer } from "effect/ai";
import { HttpRouter, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import type { Permission } from "@shivaedev/access/permission.ts";
import type { AuthUnavailable, Forbidden, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { Identity, SessionUser } from "@shivaedev/identity/identity.ts";
import { hasPermission } from "@shivaedev/identity/permission.ts";
import { withSessionUser } from "@shivaedev/identity/server/session.ts";
import { DuplicateRegistration } from "#DuplicateRegistration.ts";

export interface Audience<E = never, R = never> {
	readonly permission?: Permission;
	readonly tools: Layer.Layer<never, E, R>;
}

export interface McpOptions<E, R> {
	readonly allowedOrigins?: readonly string[];
	readonly audiences: readonly Audience<E, R>[];
	readonly name: string;
	readonly path: HttpRouter.PathInput;
	readonly resourceMetadataUrl: string;
	readonly version: string;
}

function rejection(error: AuthUnavailable | Forbidden | Unauthorized, metadataUrl: string) {
	return HttpServerResponse.empty({
		headers: error._tag === "Unauthorized" ? { "cache-control": "no-store", "www-authenticate": `Bearer resource_metadata="${metadataUrl}"` } : {},
		status: {
			AuthUnavailable: HttpStatus.fromLiteral("ServiceUnavailable"),
			Forbidden: HttpStatus.fromLiteral("Forbidden"),
			Unauthorized: HttpStatus.fromLiteral("Unauthorized"),
		}[error._tag],
	});
}

type Claims = Map<string, string>;

function audienceName({ permission }: Audience<unknown, unknown>, index: number) {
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
		const permitted = McpServer.visibility(() => Effect.map(SessionUser, (user) => hasPermission(user, permission)));
		return tools.pipe(Layer.provide(permitted.layer));
	};
}

export function mcpRoutes<E, R>(options: McpOptions<E, R>) {
	return HttpRouter.use((router) =>
		Effect.gen(function* () {
			// The endpoint gets its own router and memo map, so another endpoint on the same host never shares its MCP registry.
			// Its name claims are made per build too, so one routes value built into two hosts never collides with itself.
			const endpoint = yield* HttpRouter.toHttpEffect(
				McpServer.layerHttpRequestScoped({
					...options,
					protocols: [McpProtocol.v2026_07_28],
					registrations: Layer.mergeAll(Layer.empty, ...options.audiences.map(registrations(new Map()))),
				}),
			);
			yield* router.add("*", options.path, (request) =>
				Effect.all([Identity, SessionUser]).pipe(
					withSessionUser(request.headers, request.url),
					Effect.matchEffect({
						onFailure: (error) => Effect.succeed(rejection(error, options.resourceMetadataUrl)),
						onSuccess: ([identity, user]) => endpoint.pipe(Effect.provideService(Identity, identity), Effect.provideService(SessionUser, user)),
					}),
				),
			);
		}),
	);
}
