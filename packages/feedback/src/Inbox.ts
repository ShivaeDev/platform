import { Schema } from "effect";
import { ReadErrors } from "@shivaedev/admin/permissions.ts";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
import { feedbackKeys } from "#feedbackKeys.ts";
import { adminFeedbackWire } from "#generated/Inbox.ts";
import { entriesAboutErrors, entriesPage, markDone } from "#server/entries.ts";

const Entries = query("entries", {
	payload: { cursor: Schema.optionalKey(Schema.String.check(Schema.isUUID())) },
	reads: () => [feedbackKeys.list],
	*run({ cursor }) {
		return yield* entriesPage(cursor);
	},
});

const AboutErrors = query("aboutErrors", {
	reads: () => [feedbackKeys.list],
	*run() {
		return yield* entriesAboutErrors;
	},
});

const Done = command("done", {
	invalidates: () => [feedbackKeys.list],
	payload: { id: Schema.String.check(Schema.isUUID()) },
	*run({ id }) {
		yield* markDone(id);
	},
});

// Whoever may read what broke may read what people say about it, so an app declares no permission for the inbox.
export const Inbox = defineModule({
	middleware: permissionMiddleware(ReadErrors),
	name: "admin.feedback",
	operations: [Entries, AboutErrors, Done],
	wire: adminFeedbackWire,
});
