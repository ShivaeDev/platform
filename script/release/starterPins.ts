import { join } from "node:path";
import { Effect, FileSystem, Schema } from "effect";
import { ReleaseError } from "@shivaedev/releases/error.ts";
import type { ReleasePlan } from "@shivaedev/releases/model.ts";
import { publishedDependencies } from "@shivaedev/releases/planner.ts";
import { readWorkspace } from "@shivaedev/releases/workspace.ts";

const PINS_PATH = "examples/starter/published-versions.json";
const Versions = Schema.fromJsonString(Schema.Record(Schema.String, Schema.String));

type Pins = Readonly<Record<string, string>>;

export const readStarterPins = Effect.fn("Release.readStarterPins")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	return yield* Schema.decodeUnknownEffect(Versions)(yield* fs.readFileString(join(root, PINS_PATH))).pipe(
		Effect.mapError((cause) => new ReleaseError({ cause, message: `Fix ${PINS_PATH} to map package names to versions.` })),
	);
});

export const starterPinProblems = Effect.fn("Release.starterPinProblems")(function* (root: string, pins: Pins) {
	const { packages } = yield* readWorkspace(root);
	const published = new Map(packages.filter(({ manifest }) => !manifest.private).map(({ manifest }) => [manifest.name, manifest]));
	return Object.entries(pins).flatMap(([name, pin]) => {
		const manifest = published.get(name);
		if (manifest?.version !== pin) {
			return [`${PINS_PATH}: ${name} is pinned to ${pin}, but the workspace publishes ${manifest?.version ?? "no such package"}.`];
		}
		return publishedDependencies(manifest)
			.filter((dependency) => published.has(dependency) && !Object.hasOwn(pins, dependency))
			.map((dependency) => `${PINS_PATH}: ${name} depends on ${dependency}, which has no pin.`);
	});
});

export const alignStarterPins = Effect.fn("Release.alignStarterPins")(function* (root: string, plan: ReleasePlan) {
	const pins = yield* readStarterPins(root);
	const released = plan.releases.filter(({ name }) => Object.hasOwn(pins, name)).map(({ name, to }) => [name, to]);
	yield* (yield* FileSystem.FileSystem).writeFileString(
		join(root, PINS_PATH),
		`${JSON.stringify({ ...pins, ...Object.fromEntries(released) }, null, "\t")}\n`,
	);
});
