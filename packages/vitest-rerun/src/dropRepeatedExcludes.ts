import type { Vitest } from "vitest/node";

// Every project appends the same default excludes to the one list they share, so a large workspace matches each source file against thousands of repeated patterns.
export function dropRepeatedExcludes({ config }: Vitest) {
	config.coverage.exclude = [...new Set(config.coverage.exclude)];
}
