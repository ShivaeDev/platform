const SOURCES = "{examples,packages}/*/src/**/*.{ts,tsx}";

// `include` makes Vitest parse every source that the run did not load, which takes a shard 5 to 10 seconds. Tally adds the reports of all shards together,
// so the first shard does it for all of them, and the others say with `exclude` which of the loaded files are sources.
export function coverageFiles(args: readonly string[]) {
	// The icons are generated, one file each.
	const exclude = ["**/*.d.ts", "**/*.test.*", "**/*.spec.*", "**/test-support/**", "**/icon/src/*Icon.ts"];
	const laterShard = args.some((arg) => /^--shard=(?!1\/)/u.test(arg));
	return laterShard ? { exclude: [...exclude, `!${SOURCES}`] } : { exclude, include: [SOURCES] };
}
