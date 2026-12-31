import { Effect, Schema } from "effect";
import * as Base64 from "effect/encoding/Base64";
import { CreateAppError } from "#CreateAppError.ts";
import { entryBytes } from "#entryBytes.ts";
import { bytesOf, textOf } from "#fileContent.ts";
import { frameworkCatalog, referencedCatalogs } from "#frameworkCatalog.ts";

export const Versions = Schema.Record(Schema.String, Schema.String);
export const Template = Schema.Array(Schema.Struct({ content: Schema.String, path: Schema.String }));
export type Template = typeof Template.Type;
export const decodeTemplate = Schema.decodeUnknownSync(Schema.fromJsonString(Template));

export const templateText = Effect.fn("CreateApp.templateText")(function* (template: Template, path: string) {
	const entry = template.find((file) => file.path === path);
	return entry === undefined ? "" : textOf(yield* entryBytes(entry));
});

export const appTemplate = Effect.fn("CreateApp.appTemplate")(function* (template: Template, minimal = false, appWorkspace = "") {
	const starterManifest = yield* templateText(template, "package.json");
	const manifest = minimal ? yield* minimalManifest(starterManifest) : starterManifest;
	const workspace = referencedCatalogs(yield* templateText(template, "pnpm-workspace.yaml"), manifest, appWorkspace);
	const contents = new Map([
		["package.json", manifest],
		["pnpm-workspace.yaml", workspace],
	]);
	return (
		template
			// Templates up to create-app 0.58 also list a second manifest for minimal apps and an empty baseline, which must not conflict with an app's own.
			.filter(
				({ content, path }) =>
					path !== "package.minimal.json"
					&& !(path === "quality-baseline.jsonl" && content === "")
					&& !(minimal && path.startsWith("src/modules/notes/")),
			)
			.map((entry) => {
				const content = contents.get(entry.path);
				return content === undefined ? entry : { ...entry, content: Base64.encode(bytesOf(content)) };
			})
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

const minimalManifest = Effect.fn("CreateApp.minimalManifest")(function* (source: string) {
	const manifest = yield* decodeManifestEffect(source);
	const { "@tanstack/react-table": _table, ...dependencies } = manifest.dependencies;
	return manifestJson({ ...manifest, dependencies });
});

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

const prepareManifest = Effect.fn("CreateApp.prepareManifest")(function* (source: string, versions: Readonly<Record<string, string>>) {
	const manifest = yield* decodeManifestEffect(source);
	const { "check:published": _check, ...scripts } = manifest.scripts;
	const prepared = {
		...manifest,
		dependencies: yield* frameworkReferences(manifest.dependencies, versions),
		devDependencies: yield* frameworkReferences(manifest.devDependencies, versions),
		scripts: Object.fromEntries(Object.entries(scripts).map(([name, script]) => [name, script.replaceAll("--conditions=@shivaedev/source ", "")])),
	};
	return manifestJson(prepared);
});

interface Release {
	readonly commit: string;
	readonly peers: (workspace: string) => string;
	readonly versions: Readonly<Record<string, string>>;
}

export const prepareFile = Effect.fn("CreateApp.prepareFile")(function* (path: string, content: Uint8Array, { commit, peers, versions }: Release) {
	if (path === "package.json") {
		return bytesOf(yield* prepareManifest(textOf(content), versions));
	}
	if (path === "pnpm-workspace.copy.yaml") {
		return bytesOf(frameworkCatalog(peers(textOf(content)), versions));
	}
	if (path === "tsconfig.json") {
		return bytesOf(textOf(content).replaceAll('["@shivaedev/source"]', "[]"));
	}
	if (path === ".github/workflows/ci.yml") {
		return bytesOf(textOf(content).replace("app-ci.yml@main", `app-ci.yml@${commit}`));
	}
	return content;
});
