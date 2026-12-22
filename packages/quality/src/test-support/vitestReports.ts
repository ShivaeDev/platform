import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Schema } from "effect";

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

export function coveredFiles(root: string): readonly string[] {
	const records = readFileSync(join(root, "coverage/lcov.info"), "utf8").matchAll(/^SF:(?<path>.+)$[\s\S]*?^FNH:(?<executed>\d+)$/gmu);
	return [...records]
		.map(({ groups }) => `${groups?.path ?? ""} ${groups?.executed === "0" ? "never executed" : "executed"}`)
		.sort((left, right) => left.localeCompare(right));
}
