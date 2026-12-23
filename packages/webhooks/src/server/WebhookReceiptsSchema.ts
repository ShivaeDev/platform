import { Context, Effect } from "effect";

// The route and retention read it. The component takes its schema as an option, because a migration builds no services.
export const WebhookReceiptsSchema = Context.Reference<string | undefined>("@shivaedev/webhooks/WebhookReceiptsSchema", {
	defaultValue: () => undefined,
});

export function inReceiptsSchema(schema: string | undefined, table: string) {
	return schema === undefined ? table : `${schema}.${table}`;
}

export const receiptsTable = Effect.gen(function* () {
	return inReceiptsSchema(yield* WebhookReceiptsSchema, "webhook_receipts");
});
