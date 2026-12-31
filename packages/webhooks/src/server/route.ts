import { Cause, type Config, Effect, Layer, type Redacted } from "effect";
import { HttpRouter, HttpServerRespondable, HttpServerResponse } from "effect/http";
import type * as Reactivity from "effect/reactivity/Reactivity";
import type { SqlClient } from "effect/sql";
import { problemResponse } from "@shivaedev/errors/problemResponse.ts";
import { NotFound, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { readBoundedBody } from "@shivaedev/http/server/boundedBody.ts";
import { diagnosticError } from "#server/diagnostics.ts";
import { receive } from "#server/receive.ts";
import type { WebhookSource } from "#server/registration.ts";
import { receiptsTable } from "#server/WebhookReceiptsSchema.ts";

export interface WebhookRouteOptions<R = never, E = never> {
	readonly basePath: `/${string}`;
	readonly sources: Readonly<Record<string, WebhookSource<R, E>>>;
}

type SourceServices<T> = T extends WebhookSource<infer R, unknown> ? R : never;
type RouteLayer<R> = Layer.Layer<never, Config.ConfigError, HttpRouter.HttpRouter | R | SqlClient.SqlClient | Reactivity.Reactivity>;

const webhookBody = readBoundedBody().pipe(
	Effect.map((body) => new Uint8Array(body)),
	Effect.catchTag("RequestBodyTooLarge", (error) => HttpServerRespondable.toResponse(error)),
);

function receiptFailure(error: unknown) {
	const response = problemResponse(new ServiceUnavailable({ message: "Webhook receipt failed" }));
	const diagnostic = diagnosticError(error);
	const cause = Cause.fail(diagnostic);
	const responseCause = Cause.map(cause, (failure) =>
		Object.assign(new Error("Webhook receipt failed", { cause: failure }), {
			[HttpServerRespondable.symbol]: () => Effect.succeed(response),
		}),
	);
	return Effect.logError("Webhook receipt failed", cause).pipe(
		Effect.annotateLogs({ errorTag: diagnostic._tag }),
		Effect.andThen(Effect.failCause(responseCause)),
	);
}

export function webhookRoute<R = never, E = never>(options: WebhookRouteOptions<R, E>): RouteLayer<R>;
export function webhookRoute<const TSources extends Readonly<Record<string, WebhookSource<unknown, unknown>>>>(
	options: Pick<WebhookRouteOptions, "basePath"> & { readonly sources: TSources },
): RouteLayer<SourceServices<TSources[keyof TSources]>>;
export function webhookRoute<R, E = never>(options: WebhookRouteOptions<R, E>) {
	return Layer.unwrap(
		Effect.gen(function* () {
			const table = yield* receiptsTable;
			const keys = new Map<string, Redacted.Redacted<string>>();
			for (const [name, source] of Object.entries(options.sources)) {
				keys.set(name, yield* source.key);
			}
			return HttpRouter.add("POST", `/${options.basePath.replace(/^\/|\/$/gu, "")}/:source`, (request) =>
				Effect.gen(function* () {
					const { params } = yield* HttpRouter.RouteContext;
					const name = params.source ?? "";
					const source = Object.hasOwn(options.sources, name) ? options.sources[name] : undefined;
					const key = keys.get(name);
					if (source === undefined || key === undefined) {
						return problemResponse(new NotFound({ message: "Unknown webhook source" }));
					}
					const body = yield* webhookBody;
					if (HttpServerResponse.isHttpServerResponse(body)) {
						return body;
					}
					yield* Effect.annotateLogsScoped({ "webhook.delivery": source.strategy.delivery(request.headers).id, "webhook.source": name });
					return yield* receive(name, source, key, body, request.headers, table);
				}).pipe(Effect.catch(receiptFailure)),
			);
		}),
	);
}
