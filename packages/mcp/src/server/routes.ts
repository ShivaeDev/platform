import { Effect, type Layer } from "effect";
import { McpProtocol, McpServer } from "effect/ai";
import { HttpRouter, HttpServerResponse } from "effect/http";
import type { Permission } from "@shivaedev/access/permission.ts";
import { problemResponse } from "@shivaedev/errors/problemResponse.ts";
import type { AuthUnavailable, Forbidden, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { asCaller, requireSession, type Session } from "@shivaedev/identity/server/session.ts";
import { CallingProgram } from "#CallingProgram.ts";
import { mergedAudiences } from "#server/audienceTools.ts";

export interface Audience<E = never, R = never> {
	readonly permission?: Permission;
	readonly tools: Layer.Layer<never, E, R>;
}

export type AnyAudience = Audience<unknown, unknown>;

// It takes the type of the audiences as they are, because tools for different audiences use different services.
export interface McpOptions<TAudience extends AnyAudience> {
	readonly audiences: readonly TAudience[];
	readonly instructions?: string | undefined;
	readonly name: string;
	readonly path: HttpRouter.PathInput;
	readonly resourceMetadataUrl: string;
	readonly version: string;
}

function rejection(error: AuthUnavailable | Forbidden | Unauthorized, metadataUrl: string) {
	return HttpServerResponse.setHeaders(
		problemResponse(error),
		error._tag === "Unauthorized" ? { "cache-control": "no-store", "www-authenticate": `Bearer resource_metadata="${metadataUrl}"` } : {},
	);
}

function programOf({ program }: Session) {
	return program === undefined ? Effect.die("The session provider of an MCP endpoint returns the program beside its user") : Effect.succeed(program);
}

function endpointRoutes<E, R>(options: McpOptions<Audience<E, R>>) {
	return HttpRouter.use((router) =>
		Effect.gen(function* () {
			const endpoint = yield* HttpRouter.toHttpEffect(
				McpServer.layerHttp({
					...options,
					// A subscription is a request that never ends, and it would hold every deploy until the drain gives up.
					allowSubscriptions: false,
					protocols: [McpProtocol.v2026_07_28, McpProtocol.v2025_11_25, McpProtocol.v2025_06_18, McpProtocol.v2025_03_26],
					registrations: mergedAudiences(options.audiences),
				}),
			);
			yield* router.add("*", options.path, (request) =>
				Effect.matchEffect(requireSession(request.headers, request.url), {
					onFailure: (error) => Effect.succeed(rejection(error, options.resourceMetadataUrl)),
					onSuccess: (session) => endpoint.pipe(Effect.provideServiceEffect(CallingProgram, programOf(session)), asCaller(session)),
				}),
			);
		}),
	);
}

export function mcpRoutes<TAudience extends AnyAudience>(
	options: McpOptions<TAudience>,
): ReturnType<typeof endpointRoutes<Layer.Error<TAudience["tools"]>, Layer.Services<TAudience["tools"]>>>;
export function mcpRoutes(options: McpOptions<AnyAudience>) {
	return endpointRoutes(options);
}
