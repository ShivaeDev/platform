import { Effect, Schema } from "effect";
import * as Base64 from "effect/encoding/Base64";
import { CreateAppError } from "#CreateAppError.ts";
import { bytesOf, textOf } from "#fileContent.ts";
import { frameworkCatalog } from "#frameworkCatalog.ts";

export const Versions = Schema.Record(Schema.String, Schema.String);
export const Template = Schema.Array(Schema.Struct({ content: Schema.String, path: Schema.String }));
export type Template = typeof Template.Type;
export const decodeTemplate = Schema.decodeUnknownSync(Schema.fromJsonString(Template));

const rewrittenMinimalFiles = new Set([
	"src/admin/foundation.ts",
	"src/admin/modules.ts",
	"src/server/modules.ts",
	"src/server/workerModules.ts",
	"src/client/modules.ts",
]);

export const appTemplate = Effect.fn("CreateApp.appTemplate")(function* (template: Template, minimal = false) {
	const minimalManifest = template.find((entry) => entry.path === "package.minimal.json");
	const files = template.filter((entry) => entry.path !== "package.minimal.json");
	if (!minimal) {
		return files;
	}
	return yield* Effect.forEach(
		files.filter((entry) => !entry.path.startsWith("src/modules/notes/")),
		Effect.fnUntraced(function* (entry: Template[number]): Effect.fn.Return<Template[number], CreateAppError> {
			if (entry.path === "package.json" && minimalManifest !== undefined) {
				return { ...entry, content: minimalManifest.content };
			}
			// Updates must reconstruct historical minimal files exactly to recognize unmodified deletions.
			if (!rewrittenMinimalFiles.has(entry.path)) {
				return entry;
			}
			const bytes = yield* Effect.fromResult(Base64.decode(entry.content)).pipe(
				Effect.mapError((cause) => new CreateAppError({ message: `Failed to render template file ${entry.path}` }, { cause })),
			);
			const source = textOf(bytes)
				.replace(/^import .* from "#modules\/notes\/.*";\n/gmu, "")
				.replace(/,?\s*\b(?:noteQueue|notesModule|notesRegistration|notesWorker)\b/gu, "");
			return { ...entry, content: Base64.encode(bytesOf(source)) };
		}),
	);
});

const Manifest = Schema.Struct({
	dependencies: Versions,
	devDependencies: Versions,
	engines: Versions,
	imports: Versions,
	name: Schema.String,
	packageManager: Schema.String,
	private: Schema.Boolean,
	quality: Schema.optional(Schema.Unknown),
	scripts: Versions,
	shivaedevSkills: Schema.optional(Schema.Array(Schema.String)),
	type: Schema.String,
	version: Schema.String,
});
export const decodeManifest = Schema.decodeUnknownSync(Schema.fromJsonString(Manifest));
const decodeManifestEffect = Schema.decodeUnknownEffect(Schema.fromJsonString(Manifest));
// Decoding does not keep input key order, so the generated manifest lists its fields in package.json order.
const manifestOrder = [
	"name",
	"version",
	"private",
	"type",
	"imports",
	"scripts",
	"dependencies",
	"devDependencies",
	"packageManager",
	"engines",
	"quality",
	"shivaedevSkills",
] as const satisfies ReadonlyArray<keyof typeof Manifest.Type>;

export function manifestJson(manifest: typeof Manifest.Type) {
	return `${JSON.stringify(Object.fromEntries(manifestOrder.map((key) => [key, manifest[key]])), null, "\t")}\n`;
}

const frameworkReferences = Effect.fn("CreateApp.frameworkReferences")(function* (
	dependencies: Readonly<Record<string, string>>,
	versions: Readonly<Record<string, string>>,
) {
	const references: Array<readonly [string, string]> = [];
	for (const [name, version] of Object.entries(dependencies)) {
		if (!version.startsWith("workspace:")) {
			references.push([name, version]);
			continue;
		}
		if (!/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/u.test(versions[name] ?? "")) {
			return yield* new CreateAppError({ message: `${name}: name an exact published version in published-versions.json` });
		}
		references.push([name, "catalog:framework"]);
	}
	return Object.fromEntries(references);
});

export const prepareManifest = Effect.fn("CreateApp.prepareManifest")(function* (
	source: string,
	versions: Readonly<Record<string, string>>,
	minimal = false,
) {
	const manifest = yield* decodeManifestEffect(source);
	const { "check:published": _check, ...scripts } = manifest.scripts;
	const prepared = {
		...manifest,
		dependencies: yield* frameworkReferences(
			Object.fromEntries(Object.entries(manifest.dependencies).filter(([name]) => !minimal || name !== "@tanstack/react-table")),
			versions,
		),
		devDependencies: yield* frameworkReferences(manifest.devDependencies, versions),
		scripts: Object.fromEntries(Object.entries(scripts).map(([name, script]) => [name, script.replaceAll("--conditions=@shivaedev/source ", "")])),
	};
	return manifestJson(prepared);
});

export const prepareFile = Effect.fn("CreateApp.prepareFile")(function* (
	path: string,
	content: Uint8Array,
	versions: Readonly<Record<string, string>>,
	commit: string,
) {
	if (path === "package.json") {
		return bytesOf(yield* prepareManifest(textOf(content), versions));
	}
	if (path === "pnpm-workspace.copy.yaml") {
		return bytesOf(frameworkCatalog(textOf(content), versions));
	}
	if (["tsconfig.json", "vite.config.ts", "vitest.config.ts", "src/server/dev.ts"].includes(path)) {
		return bytesOf(textOf(content).replaceAll('["@shivaedev/source"]', "[]"));
	}
	if (path === ".github/workflows/ci.yml") {
		return bytesOf(textOf(content).replace("app-ci.yml@main", `app-ci.yml@${commit}`));
	}
	return content;
});
