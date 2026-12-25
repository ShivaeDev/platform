import { Effect } from "effect";
import { defineRule } from "@shivaedev/quality/rule.ts";
import { manifestFiles } from "#quality/manifestFiles.ts";

const WORKSPACE = "pnpm-workspace.yaml";
const IGNORED_OVERRIDE_KEYS = ["overrides", "pnpm", "resolutions"] as const;
const OVERRIDES = /^overrides:\n(?:[ #].*\n?|\n)*/mu;
const OUTSIDE_CATALOG = /^ +["']?(?<name>[^"':\s#]+)["']?: +["']?(?!catalog:)(?<value>[^"'\s]+)/gmu;

function lineAt(text: string, index: number) {
	return text.slice(0, index).split("\n").length;
}

function outsideCatalog(workspace: string) {
	const section = OVERRIDES.exec(workspace);
	return [...(section?.[0] ?? "").matchAll(OUTSIDE_CATALOG)].map(({ groups, index }) => ({
		line: lineAt(workspace, (section?.index ?? 0) + index),
		override: `${groups?.name}: ${groups?.value}`,
	}));
}

export const catalogOverrides = defineRule({
	check: Effect.fn("CatalogOverrides.check")(function* (inputs) {
		const manifests = yield* manifestFiles(inputs);
		return [
			...manifests.flatMap(({ fields, path }) =>
				IGNORED_OVERRIDE_KEYS.filter((key) => fields?.[key] !== undefined).map((key) => ({
					file: path,
					message: `"${key}" is not read by pnpm, so its pins would silently do nothing. Put overrides in pnpm-workspace.yaml as "catalog:" entries.`,
				})),
			),
			...outsideCatalog((yield* inputs.readText(WORKSPACE)) ?? "").map(({ line, override }) => ({
				file: WORKSPACE,
				line,
				message: `override "${override}" names a version outside the catalog. Pin the version in the catalog and override with "catalog:".`,
			})),
		];
	}),
	description: "Keep overrides in pnpm-workspace.yaml and resolve them through the catalog.",
	id: "manifests/catalog-overrides",
});
