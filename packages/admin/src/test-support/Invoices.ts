import { Effect, Schema } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command } from "@shivaedev/contract/operation.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import { invoicesWire } from "#generated/test-support/Invoices.ts";

const Print = command("print", {
	invalidates: () => [],
	payload: { customer: Schema.String },
	*run({ customer }) {
		yield* Effect.logError("Invoice not printed", new Error(`the printer is jammed: password=${customer}`));
	},
});

export const Invoices = defineModule({ middleware: AuthenticatedUser, name: "invoices", operations: [Print], wire: invoicesWire });
