import type { SeedFile } from "#testing/adapters/tree.ts";

type Script = "build" | "lint" | "test" | "typecheck";

const SCRIPTS: readonly Script[] = ["lint", "typecheck", "build", "test"];

// Each script records its name first, so a story reads which steps ran and in what order.
export function ciApplication(endings: Partial<Record<Script, string>>): SeedFile {
	const scripts = Object.fromEntries(SCRIPTS.map((name) => [name, `echo ${name} >> steps.txt && ${endings[name] ?? "exit 0"}`]));
	return { content: JSON.stringify({ name: "app", private: true, scripts, type: "module" }), path: "package.json" };
}
