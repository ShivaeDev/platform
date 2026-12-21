import { appendFileSync } from "node:fs";
import process from "node:process";
import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Effect, ErrorReporter } from "effect";
import { mcpStdio } from "#stdio.ts";
import { ledgerTools } from "#test/stdio/tools.ts";

const reports = process.argv[2];
if (reports === undefined) {
	throw new Error("Expected a file for the application's reports");
}

// The application's own reporter, such as an error tracker, records what it receives where the story can read it.
const applicationReporter = ErrorReporter.make(({ error }) => appendFileSync(reports, `${error.message}\n`));

mcpStdio({ name: "Ledger story", tools: ledgerTools, version: "1" }).pipe(
	Effect.provide([NodeServices.layer, ErrorReporter.layer([applicationReporter])]),
	NodeRuntime.runMain,
);
