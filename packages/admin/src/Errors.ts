import { Schema } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
import { errorKeys } from "#errors/keys.ts";
import type { ErrorsRow } from "#errors/Row.ts";
import { adminErrorsWire } from "#generated/Errors.ts";
import { ReadErrors } from "#permissions.ts";
import { forgetError, listErrors } from "#server/appErrors.ts";

const List = query("list", {
	reads: () => [errorKeys.list],
	*run() {
		const errors: readonly ErrorsRow[] = yield* listErrors;
		return errors;
	},
});

const Repaired = command("repaired", {
	invalidates: () => [errorKeys.list],
	payload: { id: Schema.String.check(Schema.isUUID()) },
	*run({ id }) {
		yield* forgetError(id);
	},
});

export const Errors = defineModule({
	middleware: permissionMiddleware(ReadErrors),
	name: "admin.errors",
	operations: [List, Repaired],
	wire: adminErrorsWire,
});
