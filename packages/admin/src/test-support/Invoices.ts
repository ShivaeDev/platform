import { Effect, Schema } from "effect";
import { AiError, InternalProviderError, QuotaExhaustedError } from "effect/ai/AiError";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import { countUsage } from "@shivaedev/server/countUsage.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { invoicesWire } from "#generated/test-support/Invoices.ts";

const Print = command("print", {
	invalidates: () => [],
	payload: { customer: Schema.String },
	*run({ customer }) {
		yield* countUsage("Pages printed", 2);
		yield* Effect.logError("Invoice not printed", new Error("Printing failed", { cause: new Error(`the printer is jammed: password=${customer}`) }));
	},
});

const Due = query("due", {
	payload: { customer: Schema.String },
	reads: () => [],
	*run({ customer }) {
		return yield* Effect.succeed({ customer, on: new Date(Number.NaN) });
	},
});

const Overdue = query("overdue", {
	reads: () => [],
	*run() {
		return yield* readSql(Schema.Struct({ customer: Schema.String }))`select custommer from app_errors`;
	},
});

const Remind = command("remind", {
	invalidates: () => [],
	payload: { creditIsUsedUp: Schema.Boolean },
	*run({ creditIsUsedUp }) {
		const reason = creditIsUsedUp ? new QuotaExhaustedError({}) : new InternalProviderError({ description: "overloaded" });
		yield* Effect.logError("Reminder not written", new AiError({ method: "generateText", module: "Assistant", reason }));
	},
});

export const Invoices = defineModule({
	middleware: AuthenticatedUser,
	name: "invoices",
	operations: [Print, Remind, Due, Overdue],
	wire: invoicesWire,
});
