import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { Effect, Schema } from "effect";
import type { HttpClient } from "effect/http";
import { imageRegistry } from "#test/imageRegistry.ts";
import { linkStarterModules } from "#test/starterModules.ts";

const RailwayManifest = Schema.fromJsonString(
	Schema.Struct({ exports: Schema.Struct({ "./iac": Schema.Struct({ import: Schema.Struct({ default: Schema.String }) }) }) }),
);
const AppManifest = Schema.fromJsonString(Schema.Struct({ imports: Schema.Struct({ "#railway": Schema.String }) }));
const Variable = Schema.Struct({ name: Schema.String, type: Schema.String });
const Configured = Schema.Struct({
	resources: Schema.Array(
		Schema.Struct({
			name: Schema.String,
			source: Schema.optionalKey(Schema.Struct({ autoUpdates: Schema.optionalKey(Schema.Unknown) })),
			type: Schema.String,
			variables: Schema.optionalKey(Schema.Record(Schema.String, Schema.Unknown)),
			volume: Schema.optionalKey(Schema.Struct({ backupSchedules: Schema.optionalKey(Schema.Unknown) })),
		}),
	),
});

interface RailwayModules {
	readonly createRailwayContext: () => unknown;
	readonly railwayProject: (context: unknown) => Effect.Effect<unknown, unknown, HttpClient.HttpClient>;
}

function importFile(path: string) {
	return Effect.promise(() => import(pathToFileURL(path).href));
}

function readJson<TSchema extends Schema.Codec<unknown, string>>(schema: TSchema, path: string) {
	return Schema.decodeUnknownEffect(schema)(readFileSync(path, "utf8")).pipe(Effect.orDie);
}

// The app's own railway/iac, the module its Railway project imports, so both share one instance in this worker instead of a fresh process compiling them again.
const railwayModules = Effect.fnUntraced(function* (app: string) {
	const railway = realpathSync(join(app, "node_modules", "railway"));
	const { exports } = yield* readJson(RailwayManifest, join(railway, "package.json"));
	const { imports } = yield* readJson(AppManifest, join(app, "package.json"));
	const iac = yield* importFile(join(railway, exports["./iac"].import.default));
	const project = yield* importFile(join(app, imports["#railway"]));
	const modules: RailwayModules = { createRailwayContext: iac.createRailwayContext, railwayProject: project.railwayProject };
	return modules;
});

const railwayResources = Effect.fnUntraced(function* (app: string) {
	if (!existsSync(join(app, "node_modules"))) {
		linkStarterModules(app);
	}
	const { createRailwayContext, railwayProject } = yield* railwayModules(app);
	const registry = yield* imageRegistry(app);
	const { resources } = yield* railwayProject(createRailwayContext()).pipe(
		Effect.provide(registry),
		Effect.flatMap(Schema.decodeUnknownEffect(Configured)),
		Effect.orDie,
	);
	return resources;
}, Effect.scoped);

function sharedReferences(variables: Readonly<Record<string, unknown>> = {}) {
	return Object.values(variables)
		.flatMap((value) => (Schema.is(Variable)(value) && value.type === "sharedReference" ? [value.name] : []))
		.toSorted();
}

export function railwayReadouts(target: () => string) {
	return {
		documentedRailwayVariables: () =>
			Effect.sync(() => {
				const readme = readFileSync(join(target(), "README.md"), "utf8");
				const byService: Record<string, string[]> = {};
				for (const row of readme.matchAll(/^\| `(?<variable>[A-Z_]+)` +\| (?<services>web(?:, worker)?|worker) +\|/gmu)) {
					for (const service of row.groups?.services?.split(", ") ?? []) {
						byService[service] ??= [];
						byService[service].push(row.groups?.variable ?? "");
					}
				}
				return Object.fromEntries(Object.entries(byService).map(([service, variables]) => [service, variables.sort()]));
			}),
		railwayDatabase: () =>
			Effect.map(railwayResources(target()), (resources) => {
				const database = resources.find(({ type }) => type === "database");
				return { autoUpdates: database?.source?.autoUpdates, backups: database?.volume?.backupSchedules };
			}),
		railwaySharedVariables: () =>
			Effect.map(railwayResources(target()), (resources) =>
				Object.fromEntries(resources.filter(({ type }) => type === "service").map(({ name, variables }) => [name, sharedReferences(variables)])),
			),
	};
}
