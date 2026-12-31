import { Effect, Schema, SchemaIssue } from "effect";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { SessionUserSchema } from "#identity.ts";

const standardIssues = SchemaIssue.makeFormatterStandardSchemaV1();
const decode = Schema.decodeUnknownEffect(SessionUserSchema);

// Only the top-level key of each issue is logged: the formatted messages quote the provider's values.
function invalidFields(issue: SchemaIssue.Issue) {
	const fields = standardIssues(issue).issues.flatMap(({ path }) => {
		const [field] = path ?? [];
		return field === undefined ? [] : [String(typeof field === "object" ? field.key : field)];
	});
	return [...new Set(fields)].join(", ");
}

// A provider is code of the application, so its user is checked however it is typed.
export function decodeSessionUser(user: unknown) {
	return decode(user, { errors: "all" }).pipe(
		Effect.catchTag("SchemaError", ({ issue }) =>
			Effect.andThen(
				Effect.logError(
					`The session provider returned a user without a valid ${invalidFields(issue)}, so the request fails with AuthUnavailable. A provider returns id, name, email and emailVerified on its user.`,
				),
				Effect.fail(new AuthUnavailable({ message: "Authentication is temporarily unavailable" })),
			),
		),
	);
}
