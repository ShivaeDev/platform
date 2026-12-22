import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Schema } from "effect";

const Coverage = Schema.fromJsonString(
	Schema.Record(Schema.String, Schema.Struct({ f: Schema.Record(Schema.String, Schema.Number), path: Schema.String })),
);
const Listed = Schema.fromJsonString(Schema.Array(Schema.Struct({ file: Schema.String, projectName: Schema.String })));
const Report = Schema.fromJsonString(
	Schema.Struct({
		testResults: Schema.Array(
			Schema.Struct({
				assertionResults: Schema.Array(Schema.Struct({ failureMessages: Schema.Array(Schema.String), status: Schema.String, title: Schema.String })),
				message: Schema.String,
				name: Schema.String,
				status: Schema.String,
			}),
		),
	}),
);

const REFUSAL = /\/(?<refusal>src\/\S+ cannot call [^;]+);/u;

function refusalOr(message: string): string {
	return REFUSAL.exec(message)?.groups?.refusal ?? message;
}

export function projectFiles(root: string, stdout: string): readonly string[] {
	return Schema.decodeUnknownSync(Listed)(stdout)
		.map(({ file, projectName }) => `${file.slice(root.length + 1)} in ${projectName}`)
		.sort();
}

// A file that fails before it declares a test appears under its own path.
export function answers(root: string): Readonly<Record<string, string>> {
	const { testResults } = Schema.decodeUnknownSync(Report)(readFileSync(join(root, "report.json"), "utf8"));
	return Object.fromEntries(
		testResults.flatMap((file) =>
			file.assertionResults.length === 0
				? [[file.name.slice(root.length + 1), refusalOr(file.message)]]
				: file.assertionResults.map((test) => [test.title, test.status === "failed" ? refusalOr(test.failureMessages.join("\n")) : test.status]),
		),
	);
}

export function coveredFiles(root: string, directory: string): readonly string[] {
	return Object.values(Schema.decodeUnknownSync(Coverage)(readFileSync(join(root, directory, "coverage-final.json"), "utf8")))
		.map((file) => `${file.path.slice(root.length + 1)} ${Object.values(file.f).some((calls) => calls > 0) ? "executed" : "never executed"}`)
		.sort();
}
