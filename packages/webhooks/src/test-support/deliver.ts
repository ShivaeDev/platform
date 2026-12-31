import { STATUS_CODES } from "node:http";
import { ConfigProvider, Effect } from "effect";
import { FetchHttpClient } from "effect/http";
import { deliverWebhook, type WebhookSigner } from "@shivaedev/test-kits/webhooks/deliver.ts";
import { github, MAX_BODY_BYTES, PRIVATE_FIELD, WEBHOOK_SECRET } from "#test/fixture.ts";
import type { InboxState } from "#test/host.ts";
import { TIMESTAMPED_SECRET, timestampedHeaders, timestampedSource } from "#test/timestampedSource.ts";

interface DeliveryRequest {
	readonly body?: string;
	readonly delivery?: string | null;
	readonly event?: string | null;
	readonly sign?: WebhookSigner;
	readonly signature?: string | null;
	readonly source?: string;
}

export const DELIVERY_ID = "40bbf3db-0691-4dd1-93b3-9b0c778af4f4";

const issueBody = JSON.stringify({ action: "opened", issue: { number: 42 }, private: PRIVATE_FIELD, title: "Hello ☃ café" });
const titled = JSON.stringify({ title: PRIVATE_FIELD });
const wrongSignature = `sha256=${"0".repeat(64)}`;

const deliveries = {
	"a delivery for a repository the app is off for": { delivery: "paused-1", event: "paused" },
	"a delivery over the host's 256-byte limit": { body: "x".repeat(MAX_BODY_BYTES + 1) },
	"a delivery to a source named constructor": { source: "constructor" },
	"a delivery to an unregistered source": { source: "unknown" },
	"a delivery using a resource": { delivery: "resource-1", event: "resource" },
	"a delivery using a resource that is then refused": { delivery: "resource-2", event: "resource_refused" },
	"a delivery whose mapping copies its title into an error": { body: titled, event: "payload_failure" },
	"a delivery whose mapping dies with its title": { body: titled, event: "payload_defect" },
	"a delivery whose mapping enters issue 42 in the ledger": { delivery: "ledger-1", event: "ledger_issues" },
	"a delivery whose mapping enters issue 43 in the ledger and then refuses it": {
		body: JSON.stringify({ issue: { number: 43 } }),
		delivery: "ledger-2",
		event: "ledger_refused_issues",
	},
	"a delivery whose mapping fails with a body limit error": { event: "body_limit_failure" },
	"a delivery whose mapping fails with a frozen error": { event: "frozen_failure" },
	"a delivery whose mapping fails with a schema error": { event: "schema_failure" },
	"a delivery whose mapping fails with an unauthorized error": { event: "unauthorized_failure" },
	"a delivery whose mapping fails with its title": { body: titled, event: "payload_string_failure" },
	"a delivery with a fresh timestamp": { sign: timestampedHeaders(), source: "timestamped" },
	"a delivery with a stale timestamp": { sign: timestampedHeaders(0), source: "timestamped" },
	"a delivery with a wrong signature": { signature: wrongSignature },
	"a delivery without a delivery ID": { delivery: null },
	"a delivery without a signature": { signature: null },
	"a delivery without an event header": { event: null },
	"a non-JSON delivery with a wrong signature": { body: "not-json", signature: wrongSignature },
	"a ping": { body: JSON.stringify({ zen: PRIVATE_FIELD }), delivery: "ping-1", event: "ping" },
	"a signed non-JSON delivery": { body: "not-json" },
	"an issue delivery whose number is a string": { body: JSON.stringify({ issue: { number: PRIVATE_FIELD } }) },
	"an unlisted event whose private body is not JSON": { body: PRIVATE_FIELD, delivery: "unlisted-1", event: "unlisted" },
	"the signed issue 42 delivery": {},
} satisfies Record<string, DeliveryRequest>;

export type Delivery = keyof typeof deliveries;

// A problem answer is told by its detail, and only when its body agrees with the response status.
function answerOf(status: number, body: string, contentType: string | undefined) {
	const line = `${status} ${STATUS_CODES[status] ?? "Unknown"}`;
	if (contentType !== "application/problem+json") {
		return `${line}${body === "" ? "" : `: ${body}`}`;
	}
	const problem: { readonly detail?: string; readonly status?: number; readonly type?: string } = JSON.parse(body);
	if (problem.status !== status || problem.type !== "about:blank") {
		return `${line}: mismatched problem ${body}`;
	}
	return `${line} problem${problem.detail === undefined ? "" : `: ${problem.detail}`}`;
}

export function deliver(state: InboxState, delivery: Delivery, id = DELIVERY_ID) {
	const request: DeliveryRequest = deliveries[delivery];
	const body = request.body ?? issueBody;
	return Effect.gen(function* () {
		const response = yield* deliverWebhook({
			body,
			headers: {
				"x-github-delivery": request.delivery === undefined ? id : request.delivery,
				"x-github-event": request.event === undefined ? "issues" : request.event,
				...(request.signature === undefined ? {} : { "x-hub-signature-256": request.signature }),
			},
			...(request.sign === undefined ? {} : { sign: request.sign }),
			source: request.source === "timestamped" ? timestampedSource : github,
			url: `${state.url}/hooks/${request.source ?? "github"}`,
		});
		state.sent.push({ body, signature: response.request.headers["x-hub-signature-256"] ?? null });
		const answer = answerOf(response.status, yield* response.text, response.headers["content-type"]);
		state.answers.push(answer);
		return answer;
	}).pipe(
		Effect.provide(FetchHttpClient.layer),
		Effect.provide(
			ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "TIMESTAMPED_WEBHOOK_SECRET": TIMESTAMPED_SECRET, "WEBHOOK_SECRET": WEBHOOK_SECRET } })),
		),
		Effect.orDie,
	);
}
