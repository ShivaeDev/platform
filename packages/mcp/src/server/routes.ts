import { Effect, type Layer } from "effect";
import { McpProtocol, McpServer } from "effect/ai";
import { HttpRouter, HttpServerResponse } from "effect/http";
import * as ProblemDetails from "effect/http/ProblemDetails";
import type { Permission } from "@shivaedev/access/permission.ts";
import { problemDetails } from "@shivaedev/errors/problemDetails.ts";
import type { AuthUnavailable, Forbidden, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { Identity, SessionUser } from "@shivaedev/identity/identity.ts";
import { withSessionUser } from "@shivaedev/identity/server/session.ts";
import { mergedAudiences } from "#server/audienceTools.ts";

export interface Audience<E = never, R = never> {
	readonly permission?: Permission;
	readonly tools: Layer.Layer<never, E, R>;
}

export type AnyAudience = Audience<unknown, unknown>;

// It takes the type of the audiences as they are, because tools for different audiences use different services.
export interface McpOptions<TAudience extends AnyAudience> {
	readonly audiences: readonly TAudience[];
	readonly name: string;
	readonly path: HttpRouter.PathInput;
	readonly resourceMetadataUrl: string;
	readonly version: string;
}

function rejection(error: AuthUnavailable | Forbidden | Unauthorized, metadataUrl: string) {
	return HttpServerResponse.setHeaders(
		ProblemDetails.toResponse(problemDetails(error)),
		error._tag === "Unauthorized" ? { "cache-control": "no-store", "www-authenticate": `Bearer resource_metadata="${metadataUrl}"` } : {},
	);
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

export function mcpRoutes<TAudience extends AnyAudience>(
	options: McpOptions<TAudience>,
): ReturnType<typeof endpointRoutes<Layer.Error<TAudience["tools"]>, Layer.Services<TAudience["tools"]>>>;
export function mcpRoutes(options: McpOptions<AnyAudience>) {
	return endpointRoutes(options);
}
