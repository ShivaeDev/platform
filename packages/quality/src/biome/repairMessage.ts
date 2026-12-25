import type { Diagnostic } from "#biome/report.ts";

const REPAIRS: Readonly<Record<string, (message: string, path: string) => string>> = {
	"format": (message, path) =>
		message.startsWith("Formatter would have printed") ? `Is not formatted. Run \`${["quality fix", path].join(" ").trim()}\`.` : message,
	"lint/correctness/noComponentHookFactories": (message) =>
		`${message} Every call makes a new one, so React loses its state. Move it to module level and pass what it reads as props or arguments.`,
	"lint/correctness/noProcessGlobal": () =>
		"Uses the process global. In Effect code, use an adapters/ module with explicit imports that exposes Effect values: import process from node:process there. Read environment variables with Config instead of process.env, including in adapters/.",
	"lint/nursery/noNewArray": () =>
		"new Array() with one argument makes a length or an item, depending on its type. Write Array.from({ length }) or [item].",
	"lint/nursery/noUnsafeTypeAssertion": (message) =>
		`${message} Nothing checks this one. If the value already fits the type, let TypeScript check it: const item: Item = value. Decode data from outside with its Schema, brand a value with the brand's make, and narrow anything else with a type guard.`,
	// Biome asks for `export from`, which structure/no-barrel refuses.
	"lint/style/noExportedImports": () =>
		"Exports an import, which gives it a second name. Import it from the module that defines it wherever it is used.",
	// Biome names its strictCase option, which suppressions/biome-overrides does not let a repository turn off.
	"lint/style/useNamingConvention": (message) =>
		message.includes("strictCase") ? `${message} Spell an acronym as a word: HttpClient, userId, parseUrl.` : message,
	"lint/suspicious/noSkippedTests": (message) =>
		`${message} Repair the test, or delete it when it proves nothing. Only a test without its PostgreSQL URL may skip, through postgresTestUrl(name) from @shivaedev/test-sql/server/adapters/postgresTestUrl.ts.`,
};

export function repairMessage({ category, location, message }: Diagnostic): string {
	return REPAIRS[category ?? ""]?.(message, location.path ?? "") ?? message;
}
