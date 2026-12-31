import process from "node:process";

// Vitest hides a passing file's console output, and a file whose tests all skip passes, so the notice goes to stderr directly.
export function announce(line: string): void {
	process.stderr.write(`${line}\n`);
}
