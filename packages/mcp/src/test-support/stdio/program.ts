import { appendFileSync } from "node:fs";
import process from "node:process";
import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Effect, ErrorReporter, Layer } from "effect";
import { mcpStdio } from "#stdio.ts";
import { programFiles } from "#test/stdio/programFiles.ts";
import { programTools, SharedFile } from "#test/stdio/tools.ts";

const directory = process.argv[2];
if (directory === undefined) {
	throw new Error("Expected the folder this program works in");
}
const files = programFiles(directory);

// The application's own reporter, such as an error tracker, records what it receives where the story can read it.
const applicationReporter = ErrorReporter.make(({ error }) => appendFileSync(files.reports, `${error.message}\n`));

mcpStdio({ name: "Story program", tools: programTools(files.journal).pipe(Layer.provide(SharedFile.at(files.shared))), version: "1" }).pipe(
	Effect.provide([NodeServices.layer, ErrorReporter.layer([applicationReporter])]),
	NodeRuntime.runMain,
);
