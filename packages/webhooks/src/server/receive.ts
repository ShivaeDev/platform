import { Effect, Option, type Redacted, Result } from "effect";
import { HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import * as ProblemDetails from "effect/http/ProblemDetails";
import { SqlClient } from "effect/sql";
import { problemDetails } from "@shivaedev/errors/problemDetails.ts";
import { BadRequest, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { deleteOldReceipts } from "#server/deleteOldReceipts.ts";
import { privateFailures } from "#server/diagnostics.ts";
import { enqueueWebhookJobs, type WebhookSource } from "#server/registration.ts";
import { WebhookIgnored } from "#server/WebhookIgnored.ts";

export const receive = Effect.fn("Webhooks.receive")(function* <R, E>(
	name: string,
	source: WebhookSource<R, E>,
	key: Redacted.Redacted<string>,
	body: Uint8Array,
	headers: Readonly<Record<string, string>>,
	receiptsTable: string,
) {
	const verified = yield* source.strategy.verify(body, headers, key).pipe(Effect.result);
	if (Result.isFailure(verified)) {
		return ProblemDetails.toResponse(problemDetails(new Unauthorized({ message: "The delivery signature did not verify" })));
	}
	const { id, event } = source.strategy.delivery(headers);
	if (!(id && event)) {
		return ProblemDetails.toResponse(problemDetails(new BadRequest({ message: "Invalid delivery" })));
	}
	const definition = Object.hasOwn(source.events, event) ? source.events[event] : undefined;
	const sql = yield* SqlClient.SqlClient;
	const table = sql(receiptsTable);
	return yield* Effect.gen(function* () {
		yield* deleteOldReceipts(receiptsTable);
		const inserted = yield* sql`insert into ${table} (source, delivery_id, event, outcome, job_ids)
				values (${name}, ${id}, ${event}, 'ignored', array[]::text[])
				on conflict (source, delivery_id) do nothing returning delivery_id`;
		if (inserted.length === 0) {
			return HttpServerResponse.text("already received", { status: HttpStatus.fromLiteral("OK") });
		}
		const mapping = definition === undefined ? [] : yield* definition.decode(body, { event, id, source: name });
		if (mapping instanceof WebhookIgnored || mapping.length === 0) {
			// The receipt was inserted as ignored with no jobs, so an ignored delivery has nothing left to record.
			return HttpServerResponse.text(mapping instanceof WebhookIgnored ? `ignored: ${mapping.reason}` : "ignored", {
				status: HttpStatus.fromLiteral("OK"),
			});
		}
		const ids = (yield* enqueueWebhookJobs(mapping)).flatMap(Option.toArray);
		yield* sql`update ${table} set job_ids = array[${sql.csv(ids.map((jobId) => sql`${jobId}`))}]::text[], outcome = 'queued' where source = ${name} and delivery_id = ${id}`;
		return HttpServerResponse.text("queued", { status: HttpStatus.fromLiteral("Accepted") });
	}).pipe(
		Effect.scoped,
		privateFailures,
		// The mapping's services record their changes with transact, which refuses a native transaction it did not open.
		transact(),
		Effect.catchIf(
			(error) => error._tag === "WebhookPayloadError",
			() => Effect.succeed(ProblemDetails.toResponse(problemDetails(new BadRequest({ message: "The delivery payload did not decode" })))),
		),
		privateFailures,
	);
});
