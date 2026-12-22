import type { SeedFile } from "#testing/adapters/tree.ts";

// Every statement is one line, so a file of n statements runs n - 150 lines over the default limit of structure/max-lines.
export function statements(path: string, count: number): SeedFile {
	return { content: Array.from({ length: count }, (_, index) => `String(${index});\n`).join(""), path };
}

export function lineDebt(path: string, count: number): string {
	return `{"path":"${path}","rule":"structure/max-lines","count":${count}}\n`;
}
