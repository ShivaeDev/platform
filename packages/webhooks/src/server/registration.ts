import { type Config, Effect, type Option, type Redacted, Schema } from "effect";
import type { PgBossError, PgBossPayloadError } from "@shivaedev/jobs/server/error.ts";
import type { WebhookIgnored } from "#server/WebhookIgnored.ts";
import { WebhookPayloadError } from "#server/WebhookPayloadError.ts";
import type { WebhookUnauthorized } from "#server/WebhookUnauthorized.ts";

// An enqueue that runs only once the delivery is new, such as `HandleIssue.enqueue({ number })`.
export type WebhookJob<R = never> = Effect.Effect<Option.Option<string>, PgBossError | PgBossPayloadError, R>;

export interface WebhookDelivery {
	readonly event: string;
	readonly id: string;
	readonly source: string;
}

// An empty list ignores the delivery; WebhookIgnored ignores it and tells the sender why.
export type WebhookMapping<R = never> = readonly WebhookJob<R>[] | WebhookIgnored;

export interface WebhookEvent<R = never, E = never> {
	readonly decode: (body: Uint8Array, delivery: WebhookDelivery) => Effect.Effect<WebhookMapping<R>, WebhookPayloadError | E, R>;
}

export function webhookEvent<TSchema extends Schema.Constraint, RJobs = never, R = never, E = never>(
	schema: TSchema,
	jobs: (payload: TSchema["Type"], delivery: WebhookDelivery) => WebhookMapping<RJobs> | Effect.Effect<WebhookMapping<RJobs>, E, R>,
): WebhookEvent<TSchema["DecodingServices"] | R | RJobs, E> {
	return {
		decode: (body, delivery) =>
			Schema.decodeUnknownEffect(Schema.fromJsonString(schema))(new TextDecoder().decode(body)).pipe(
				Effect.mapError((cause) => new WebhookPayloadError({ cause })),
				Effect.flatMap((payload) => {
					const result = jobs(payload, delivery);
					return Effect.isEffect(result) ? result : Effect.succeed(result);
				}),
			),
	};
}

export interface WebhookSource<R = never, E = never> {
	readonly events: Readonly<Record<string, WebhookEvent<R, E>>>;
	readonly key: Config.Config<Redacted.Redacted<string>>;
	readonly strategy: WebhookStrategy<R>;
}

export interface WebhookStrategy<R = never> {
	readonly delivery: (headers: Readonly<Record<string, string>>) => { readonly id: string | undefined; readonly event: string | undefined };
	readonly verify: (
		body: Uint8Array,
		headers: Readonly<Record<string, string>>,
		key: Redacted.Redacted<string>,
	) => Effect.Effect<void, WebhookUnauthorized, R>;
}
