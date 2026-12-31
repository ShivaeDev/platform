import { Console, Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";

function youngIn({ stderr, stdout }: { readonly stderr: string; readonly stdout: string }) {
	return [...`${stdout}\n${stderr}`.matchAll(/(?<young>\S+@\d\S*)\s+was\s+published/gu)].map(([, young = ""]) => young);
}

const olderVersions = Effect.fn("CreateApp.olderVersions")(function* (target: string, refused: readonly string[]) {
	const young = new Set(refused);
	while (true) {
		const names = [...young].map((version) => version.slice(0, version.lastIndexOf("@")));
		const result = yield* runCommand("pnpm", ["update", "--depth", "Infinity", "--lockfile-only", ...names], { cwd: target });
		// pnpm names only some of them at a time, and refuses to replace those while others are left.
		const more = youngIn(result).filter((version) => !young.has(version));
		if (result.exitCode === 0 || more.length === 0) {
			return { replaced: result.exitCode === 0, young };
		}
		for (const version of more) {
			young.add(version);
		}
	}
});

// pnpm installs nothing while the lockfile holds a version that is younger than `minimumReleaseAge`.
export const installedMature = Effect.fn("CreateApp.installedMature")(function* (target: string, args: readonly string[]) {
	const result = yield* runCommand("pnpm", args, { cwd: target });
	const refused = youngIn(result);
	if (refused.length === 0) {
		return result;
	}
	const { replaced, young } = yield* olderVersions(target, refused);
	if (!replaced) {
		return result;
	}
	yield* Console.log(`These were younger than minimumReleaseAge allows, so older versions took their place:\n${[...young].join("\n")}`);
	return yield* runCommand("pnpm", args, { cwd: target });
});
