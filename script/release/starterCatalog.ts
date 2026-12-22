import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import { scanCatalog } from "#quality/catalog.ts";

const STARTER_PATH = "examples/starter/pnpm-workspace.copy.yaml";

const readDrift = Effect.fn("Release.readDrift")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const workspace = scanCatalog(yield* fs.readFileString(join(root, "pnpm-workspace.yaml")));
	const versions = new Map(
		workspace.entries.filter((entry) => entry.section === "catalog" && entry.catalog === "default").map((entry) => [entry.name, entry.value]),
	);
	const text = yield* fs.readFileString(join(root, STARTER_PATH));
	const drift = scanCatalog(text).entries.flatMap((entry) => {
		const expected = versions.get(entry.name);
		return entry.section === "catalog" && entry.catalog === "default" && expected !== undefined && entry.value !== expected
			? [{ ...entry, expected }]
			: [];
	});
	return { drift, text };
});

export const starterCatalogProblems = Effect.fn("Release.starterCatalogProblems")(function* (root: string) {
	const { drift } = yield* readDrift(root);
	return drift.map(
		(entry) => `${STARTER_PATH}: catalog entry ${entry.name} pins ${entry.value}, but the root pnpm-workspace.yaml pins ${entry.expected}.`,
	);
});

export const alignStarterCatalog = Effect.fn("Release.alignStarterCatalog")(function* (root: string) {
	const { drift, text } = yield* readDrift(root);
	if (drift.length > 0) {
		const lines = text.split("\n").map((line, index) => {
			const entry = drift.find((candidate) => candidate.line === index + 1);
			return entry === undefined ? line : line.replace(entry.value, entry.expected);
		});
		yield* (yield* FileSystem.FileSystem).writeFileString(join(root, STARTER_PATH), lines.join("\n"));
	}
});
