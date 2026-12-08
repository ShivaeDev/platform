import { Context, Effect } from "effect";

// The receipts component, the route and retention read this one setting, so they always name the same tables.
export const WebhookReceiptsSchema = Context.Reference<string | undefined>("@shivaedev/webhooks/WebhookReceiptsSchema", {
	defaultValue: () => undefined,
});

export function inReceiptsSchema(schema: string | undefined, table: string) {
	return schema === undefined ? table : `${schema}.${table}`;
}

export const receiptsTable = Effect.gen(function* () {
	return inReceiptsSchema(yield* WebhookReceiptsSchema, "webhook_receipts");
});
