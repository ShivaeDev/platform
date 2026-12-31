import { dirname, join } from "node:path";
import { Effect, FileSystem } from "effect";
import { initRepository, git as repositoryGit } from "#release/test-support/git.ts";

export function catalog(entries: Readonly<Record<string, string>>) {
	const lines = Object.entries({ "@types/node": "24.19.2", "lucide-react": "1.57.0", ...entries }).map(
		([name, version]) => `  "${name}": ${version}\n`,
	);
	return `packages:\n  - packages/*\n\ncatalog:\n${lines.join("")}catalogs:\n  legacy:\n    lucide-react: 1.0.0\n`;
}

export const releasePrRepository = Effect.fn("ReleasePrRepository.releasePrRepository")(function* () {
	const fs = yield* FileSystem.FileSystem;
	const temporary = yield* fs.makeTempDirectoryScoped({ prefix: "release-pr-" });
	const root = join(temporary, "workspace");
	const origin = join(temporary, "origin.git");
	yield* fs.makeDirectory(root);
	function git(...args: readonly string[]) {
		return Effect.map(repositoryGit(root, ...args), (output) => output.trim());
	}
	const write = Effect.fn("ReleasePrRepository.write")(function* (path: string, text: string) {
		yield* fs.makeDirectory(dirname(join(root, path)), { recursive: true });
		yield* fs.writeFileString(join(root, path), text);
	});
	const writePackage = Effect.fn("ReleasePrRepository.writePackage")(function* (
		manifest: Readonly<Record<string, unknown>> & { readonly name: string; readonly version: string },
		notes = "### Fixed\n\n- Released behavior.",
	) {
		const directory = `packages/${manifest.name.slice("@shivaedev/".length)}`;
		yield* write(`${directory}/package.json`, `${JSON.stringify(manifest, null, "\t")}\n`);
		yield* write(`${directory}/CHANGELOG.md`, `# Changelog\n\n## ${manifest.version} - 2026-10-01\n\n${notes}\n`);
	});
	const push = Effect.fn("ReleasePrRepository.push")(function* (message: string) {
		yield* git("add", ".");
		yield* git("commit", "-m", message);
		yield* git("push", "origin", "main");
	});
	yield* writePackage({ files: ["dist", "CHANGELOG.md"], name: "@shivaedev/platform", version: "0.15.0" });
	yield* writePackage({ name: "@shivaedev/create-app", version: "0.9.0" });
	yield* write("pnpm-workspace.yaml", catalog({ "root-only": "1.0.0" }));
	yield* write(
		"examples/starter/pnpm-workspace.copy.yaml",
		'packages: []\n\ncatalog:\n  lucide-react: 1.57.0\n  "@types/node": 24.19.2 # Node types\n  starter-only: 2.0.0\n',
	);
	yield* write(
		"package.json",
		'{"private":true,"packageManager":"pnpm@12.13.0+sha512.root-integrity","scripts":{"build:packages":"mkdir -p packages/platform/dist"}}\n',
	);
	yield* write("examples/starter/package.json", '{"name":"@shivaedev/starter","private":true,"version":"0.0.0","packageManager":"pnpm@12.13.0"}\n');
	yield* write("examples/starter/published-versions.json", '{"@shivaedev/platform":"0.15.0"}\n');
	yield* write(".changeset/README.md", "Pending changesets.\n");
	yield* initRepository(root);
	yield* initRepository(origin, "--bare");
	yield* git("config", "user.name", "Release stories");
	yield* git("config", "user.email", "release@example.test");
	yield* git("remote", "add", "origin", origin);
	yield* push("Initial packages");
	return {
		git,
		origin,
		push,
		pushMain: Effect.fn("ReleasePrRepository.pushMain")(function* (path: string, text: string | undefined) {
			yield* git("switch", "main");
			yield* text === undefined ? fs.remove(join(root, path)) : write(path, text);
			yield* push(`Change ${path}`);
		}),
		root,
		write,
		writePackage,
	};
});
