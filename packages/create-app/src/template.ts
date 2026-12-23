import { Effect, Schema } from "effect";
import * as Base64 from "effect/encoding/Base64";
import { CreateAppError } from "#CreateAppError.ts";
import { chosenFiles, entryText } from "#chosenFiles.ts";
import { bytesOf, textOf } from "#fileContent.ts";
import { frameworkCatalog, referencedCatalogs } from "#frameworkCatalog.ts";

export const Versions = Schema.Record(Schema.String, Schema.String);
export const Template = Schema.Array(Schema.Struct({ content: Schema.String, path: Schema.String }));
export type Template = typeof Template.Type;
export const decodeTemplate = Schema.decodeUnknownSync(Schema.fromJsonString(Template));

export const templateText = Effect.fn("CreateApp.templateText")(function* (template: Template, path: string) {
	const entry = template.find((file) => file.path === path);
	return entry === undefined ? "" : yield* entryText(entry);
});

export const appTemplate = Effect.fn("CreateApp.appTemplate")(function* (template: Template, minimal = false, appWorkspace = "") {
	const files = yield* chosenFiles(template, minimal);
	const manifest = yield* templateText(files, "package.json");
	return yield* Effect.forEach(
		files,
		Effect.fnUntraced(function* (entry) {
			return entry.path === "pnpm-workspace.yaml"
				? { ...entry, content: Base64.encode(bytesOf(referencedCatalogs(yield* entryText(entry), manifest, appWorkspace))) }
				: entry;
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
