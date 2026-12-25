import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import { catalogEntries } from "@shivaedev/quality/catalogEntries.ts";

const STARTER_PATH = "examples/starter/pnpm-workspace.copy.yaml";

function ownPins(workspace: string) {
	return catalogEntries(workspace).entries.filter(({ catalog }) => catalog === "");
}

const readDrift = Effect.fn("Release.readDrift")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const workspace = ownPins(yield* fs.readFileString(join(root, "pnpm-workspace.yaml")));
	const versions = new Map(workspace.map(({ name, version }) => [name, version]));
	const text = yield* fs.readFileString(join(root, STARTER_PATH));
	const drift = ownPins(text).flatMap((entry) => {
		const expected = versions.get(entry.name);
		return expected === undefined || entry.version === expected ? [] : [{ ...entry, expected }];
	});
	return { drift, text };
});

export const starterCatalogProblems = Effect.fn("Release.starterCatalogProblems")(function* (root: string) {
	const { drift } = yield* readDrift(root);
	return drift.map(
		(entry) => `${STARTER_PATH}: catalog entry ${entry.name} pins ${entry.version}, but the root pnpm-workspace.yaml pins ${entry.expected}.`,
	);
});

export const alignStarterCatalog = Effect.fn("Release.alignStarterCatalog")(function* (root: string) {
	const { drift, text } = yield* readDrift(root);
	if (drift.length > 0) {
		const lines = text.split("\n").map((line, index) => {
			const entry = drift.find((candidate) => candidate.line === index + 1);
			return entry === undefined ? line : line.replace(entry.version, entry.expected);
		});
		yield* (yield* FileSystem.FileSystem).writeFileString(join(root, STARTER_PATH), lines.join("\n"));
	}
});
