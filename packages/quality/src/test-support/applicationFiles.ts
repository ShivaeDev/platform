import type { SeedFile } from "#testing/adapters/tree.ts";

export function manifest(path: string, fields: object): SeedFile {
	return { content: `${JSON.stringify(fields, null, "\t")}\n`, path };
}

function piece(name: string, module: string): readonly SeedFile[] {
	return [
		manifest(`modules/${name}/package.json`, { exports: { "./*.ts": "./src/*.ts" }, name: `@shivaedev/${name}` }),
		{ content: `export const ${module} = 1;\n`, path: `modules/${name}/src/${module}.ts` },
	];
}

export const HOIST_WORKSPACE: SeedFile = {
	content: 'packages:\n  - modules/*\npublicHoistPattern: ["@shivaedev/*"]\n',
	path: "pnpm-workspace.yaml",
};

export const PLAIN_WORKSPACE: SeedFile = { content: "packages:\n  - modules/*\n", path: "pnpm-workspace.yaml" };

export const entryPointWorkspace: readonly SeedFile[] = [
	manifest("package.json", { name: "workspace", private: true }),
	manifest("modules/platform/package.json", {
		dependencies: { "@shivaedev/sql": "workspace:*" },
		exports: { "./package.json": "./package.json" },
		name: "@shivaedev/platform",
	}),
	manifest("modules/test-story/package.json", {
		dependencies: { "@shivaedev/test-sql": "workspace:*" },
		exports: { "./*.ts": "./src/*.ts" },
		name: "@shivaedev/test-story",
	}),
	...piece("sql", "repository"),
	...piece("test-sql", "story"),
];

export function application(path: string, fields: object): SeedFile {
	return manifest(path, { name: "app", private: true, ...fields });
}

export const platformApp = {
	dependencies: { "@shivaedev/platform": "workspace:*" },
	devDependencies: { "@shivaedev/test-story": "workspace:*" },
};

export const pieceImports: readonly SeedFile[] = [
	{ content: 'import { repository } from "@shivaedev/sql/repository.ts";\nexport const app = repository;\n', path: "modules/app/src/app.ts" },
	{ content: 'import { story } from "@shivaedev/test-sql/story.ts";\nexport const checked = story;\n', path: "modules/app/src/app.test.ts" },
];

export const generatedApplication: readonly SeedFile[] = [
	manifest("package.json", {
		dependencies: { "@shivaedev/platform": "0.34.0" },
		devDependencies: { "@shivaedev/quality": "0.41.1", "@shivaedev/test-story": "0.20.1" },
		name: "app",
		private: true,
		type: "module",
	}),
	manifest("node_modules/@shivaedev/platform/package.json", { dependencies: { "@shivaedev/sql": "0.21.0" }, name: "@shivaedev/platform" }),
	manifest("node_modules/@shivaedev/test-story/package.json", { dependencies: { "@shivaedev/test-sql": "0.9.0" }, name: "@shivaedev/test-story" }),
];

const EFFECT = "(effect@4.2.0)";
const LONGEST_PLAIN_KEY = 1024;

function lockfile(importers: string, snapshots: string): string {
	return `---\nlockfileVersion: '9.0'\n\nimporters:\n\n  .:\n    configDependencies: {}\n\npackages: {}\n\nsnapshots: {}\n---\nlockfileVersion: '9.0'\n\nimporters:\n${importers}\npackages: {}\n\nsnapshots:\n${snapshots}`;
}

function importer(path: string, dependencies: Readonly<Record<string, string>>): string {
	const entries = Object.entries(dependencies).map(
		([name, version]) => `      '${name}':\n        specifier: ${version.split("(")[0] ?? version}\n        version: ${version}\n`,
	);
	return `  ${path}:\n    dependencies:\n${entries.join("")}`;
}

function snapshot(key: string, dependencies: Readonly<Record<string, string>>): string {
	const entries = Object.entries(dependencies).map(([name, version]) => `      '${name}': ${version}\n`);
	const opening = key.length > LONGEST_PLAIN_KEY ? `  ? '${key}'\n  : ` : `  '${key}':\n    `;
	return entries.length === 0 ? `${opening}{}\n\n` : `${opening}dependencies:\n${entries.join("")}\n`;
}

export function staleMcpLockfile(mcp: string, errors: string, peers = EFFECT): SeedFile {
	return {
		content: lockfile(
			importer(".", { "@shivaedev/mcp": `${mcp}${peers}`, "@shivaedev/platform": `0.46.0${peers}` }),
			// Once the pin moves to platform's release, its snapshots and platform's coincide, as pnpm writes them once.
			[
				...new Map([
					[`@shivaedev/errors@${errors}${peers}`, {}],
					[`@shivaedev/errors@0.17.0${peers}`, {}],
					[`@shivaedev/mcp@${mcp}${peers}`, { "@shivaedev/errors": `${errors}${peers}` }],
					[`@shivaedev/mcp@0.12.0${peers}`, { "@shivaedev/errors": `0.17.0${peers}` }],
					[`@shivaedev/platform@0.46.0${peers}`, { "@shivaedev/errors": `0.17.0${peers}`, "@shivaedev/mcp": `0.12.0${peers}` }],
				]),
			]
				.map(([key, dependencies]) => snapshot(key, dependencies))
				.join(""),
		),
		path: "pnpm-lock.yaml",
	};
}

export const linkedPieceLockfile: SeedFile = {
	content: lockfile(
		[
			importer("modules/app", {
				"@shivaedev/discord": `0.3.0${EFFECT}`,
				"@shivaedev/platform": "link:../platform",
				"@shivaedev/test-story": "link:../test-story",
			}),
			importer("modules/platform", { "@shivaedev/errors": `0.17.0${EFFECT}` }),
			`  modules/test-story:\n    devDependencies:\n      '@shivaedev/errors':\n        specifier: 0.15.0\n        version: 0.15.0${EFFECT}\n`,
		].join(""),
		[
			snapshot(`@shivaedev/discord@0.3.0${EFFECT}`, { "@shivaedev/errors": `0.16.0${EFFECT}` }),
			snapshot(`@shivaedev/errors@0.15.0${EFFECT}`, {}),
			snapshot(`@shivaedev/errors@0.16.0${EFFECT}`, {}),
			snapshot(`@shivaedev/errors@0.17.0${EFFECT}`, {}),
		].join(""),
	),
	path: "pnpm-lock.yaml",
};

export function twoCopiesFinding(file: string, name: string, versions: string, newest: string): object {
	return {
		file,
		message: `pnpm-lock.yaml resolves "${name}" at ${versions}, so the application loads one copy of it per version and their classes fail each other's instanceof checks. Move the dependencies that bring an older copy to the release that brings ${newest}, or remove the ones platform already brings, so one version of "${name}" resolves.`,
		subject: name,
	};
}
