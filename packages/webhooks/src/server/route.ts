import { Cause, type Config, type Context, Effect, Layer, type Redacted } from "effect";
import { HttpRouter, HttpServerRespondable, HttpServerResponse } from "effect/http";
import * as ProblemDetails from "effect/http/ProblemDetails";
import type * as Reactivity from "effect/reactivity/Reactivity";
import type { SqlClient } from "effect/sql";
import { problemDetails } from "@shivaedev/errors/problemDetails.ts";
import { NotFound, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { readBoundedBody } from "@shivaedev/http/server/boundedBody.ts";
import type { PgBossService } from "@shivaedev/jobs/server/service.ts";
import { diagnosticError } from "#server/diagnostics.ts";
import { receive } from "#server/receive.ts";
import type { WebhookSource } from "#server/registration.ts";
import { WebhookEnqueue } from "#server/WebhookEnqueue.ts";
import { receiptsTable } from "#server/WebhookReceiptsSchema.ts";

export interface WebhookRouteOptions<TJobs, R, E = never> {
	readonly basePath: `/${string}`;
	readonly jobs: Context.Key<TJobs, Pick<PgBossService, "enqueue">>;
	readonly sources: Readonly<Record<string, WebhookSource<R, E>>>;
}

type SourceServices<T> = T extends WebhookSource<infer R, unknown> ? R : never;
type RouteLayer<TJobs, R> = Layer.Layer<never, Config.ConfigError, HttpRouter.HttpRouter | TJobs | R | SqlClient.SqlClient | Reactivity.Reactivity>;

const webhookBody = readBoundedBody().pipe(
	Effect.map((body) => new Uint8Array(body)),
	Effect.catchTag("RequestBodyTooLarge", (error) => HttpServerRespondable.toResponse(error)),
);

function receiptFailure(error: unknown) {
	const response = ProblemDetails.toResponse(problemDetails(new ServiceUnavailable({ message: "Webhook receipt failed" })));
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

export function webhookRoute<TJobs, R = never, E = never>(options: WebhookRouteOptions<TJobs, R, E>): RouteLayer<TJobs, R>;
export function webhookRoute<TJobs, const TSources extends Readonly<Record<string, WebhookSource<unknown, unknown>>>>(
	options: Pick<WebhookRouteOptions<TJobs, never>, "basePath" | "jobs"> & { readonly sources: TSources },
): RouteLayer<TJobs, SourceServices<TSources[keyof TSources]>>;
export function webhookRoute<TJobs, R, E = never>(options: WebhookRouteOptions<TJobs, R, E>) {
	return Layer.unwrap(
		Effect.gen(function* () {
			const jobs = yield* options.jobs;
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
						return ProblemDetails.toResponse(problemDetails(new NotFound({ message: "Unknown webhook source" })));
					}
					const body = yield* webhookBody;
					if (HttpServerResponse.isHttpServerResponse(body)) {
						return body;
					}
					yield* Effect.annotateLogsScoped({ "webhook.delivery": source.strategy.delivery(request.headers).id, "webhook.source": name });
					return yield* receive(name, source, key, body, request.headers, table).pipe(
						Effect.provideService(WebhookEnqueue, { enqueue: jobs.enqueue }),
					);
				}).pipe(Effect.catch(receiptFailure)),
			);
		}),
	);
}
