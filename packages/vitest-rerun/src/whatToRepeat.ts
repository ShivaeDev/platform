import { relative } from "node:path";
import type { Files } from "#tasks.ts";

const MOST_NAMED = 8;

// Whoever repairs a failure otherwise runs every test again for it, which takes minutes in a large app.
export function whatToRepeat(files: Files, cwd: string): string {
	const paths = new Set(files.map((file) => file.filepath));
	const failed = [...new Set(files.filter((file) => file.result?.state === "fail").map((file) => relative(cwd, file.filepath)))];
	const [first = ""] = failed;
	const count = `vitest-rerun: ${failed.length} of ${paths.size} test files failed.`;
	return failed.length > MOST_NAMED
		? `${count} So many often share a cause, so repair one of them first and run only that:\n  pnpm test ${first}`
		: `${count} Until they pass, run only them:\n  pnpm test ${failed.join(" ")}`;
}
