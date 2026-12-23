import { Effect, Schema } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command } from "@shivaedev/contract/operation.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import { invoicesWire } from "#generated/test-support/Invoices.ts";

// The part of the office that breaks: no invoice is ever printed.
function printed(_customer: string): Effect.Effect<string> {
	return Effect.die(new Error("the printer is jammed: password=printer-secret"));
}

const Print = command("print", {
	invalidates: () => [],
	payload: { customer: Schema.String },
	*run({ customer }) {
		return yield* printed(customer);
	},
});

export const Invoices = defineModule({ middleware: AuthenticatedUser, name: "invoices", operations: [Print], wire: invoicesWire });
