import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export interface SeedFile {
	readonly content: string;
	readonly path: string;
}

export const packageRoot = fileURLToPath(new URL("../../../", import.meta.url));

const seeded: string[] = [];

export function seedTree(...groups: ReadonlyArray<readonly SeedFile[]>): string {
	const root = mkdtempSync(join(tmpdir(), "quality-tree-"));
	seeded.push(root);
	for (const file of groups.flat()) {
		const full = join(root, file.path);
		mkdirSync(dirname(full), { recursive: true });
		writeFileSync(full, file.content);
	}
	return root;
}

export function linkPackage(root: string): void {
	mkdirSync(join(root, "node_modules", "@shivaedev"), { recursive: true });
	symlinkSync(packageRoot, join(root, "node_modules", "@shivaedev", "quality"), "dir");
}

export function linkEffect(root: string): void {
	symlinkSync(join(packageRoot, "node_modules", "effect"), join(root, "node_modules", "effect"), "dir");
}

export function linkCompiler(root: string): void {
	mkdirSync(join(root, "node_modules", "@typescript"), { recursive: true });
	symlinkSync(join(packageRoot, "node_modules", "@typescript", "native"), join(root, "node_modules", "@typescript", "native"), "dir");
}

export const DEFAULT_FILES: readonly SeedFile[] = [
	{ content: "node_modules/\n", path: ".gitignore" },
	{ content: '{ "extends": ["@shivaedev/quality/biome/preset.json"] }\n', path: "biome.json" },
	{ content: "export function value(): number {\n\treturn 1;\n}\n", path: "src/value.ts" },
];

export function defaultTree(...files: readonly SeedFile[]): string {
	const root = seedTree(DEFAULT_FILES, files);
	linkPackage(root);
	return root;
}

export function removeSeededTrees(): void {
	for (const root of seeded.splice(0)) {
		rmSync(root, { force: true, recursive: true });
	}
}

export function lines(count: number): string {
	return "export const n = 1;\n".repeat(count);
}

export function config(body: string): SeedFile {
	return { content: `export default ${body};\n`, path: "quality.config.ts" };
}
