import { Data, Result, Schema, SchemaIssue } from "effect";
import { Yaml } from "effect/encoding";
import { describeIssue } from "#standardSchema.ts";

export class PnpmWorkspaceFailure extends Data.TaggedError("PnpmWorkspaceFailure")<{
	readonly cause?: unknown;
	readonly message: string;
}> {}

// pnpm reads an empty file, and a key with no value, as no list, so both decode to an empty one.
const List = Schema.NullOr(Schema.Array(Schema.String));

function failure(problem: string, cause?: unknown): PnpmWorkspaceFailure {
	return new PnpmWorkspaceFailure({ cause, message: `pnpm-workspace.yaml: ${problem}` });
}

const formatIssue = SchemaIssue.makeFormatterStandardSchemaV1();

export function pnpmWorkspaceList(text: string, key: string): Result.Result<readonly string[], PnpmWorkspaceFailure> {
	return Result.gen(function* () {
		const document = yield* Result.mapError(Yaml.parse(text), (error) => failure(error.message, error));
		const decoded = yield* Result.mapError(
			Schema.decodeUnknownResult(Schema.NullOr(Schema.Struct({ [key]: Schema.optionalKey(List) })), { errors: "all" })(document),
			(error) => failure(`expected ${key} to be a list of strings (${formatIssue(error.issue).issues.map(describeIssue).join("; ")})`, error),
		);
		return decoded?.[key] ?? [];
	});
}

export function pnpmWorkspacePatterns(text: string): Result.Result<readonly string[], PnpmWorkspaceFailure> {
	return pnpmWorkspaceList(text, "packages");
}
