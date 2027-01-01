import type { Diagnostic } from "#biome/report.ts";
import { replacementOf } from "#manifests/replacementOf.ts";

const GIVE_A_TYPE =
	"Decode data from outside, such as JSON, with its Schema, which also gives it a type. For a value that can be anything, write unknown and narrow it with a type guard.";

function restrictedDependency(message: string): string {
	const name = /dependency (?<name>\S+) detected/u.exec(message)?.groups?.name ?? "";
	return `${message} ${replacementOf(name) ?? `The platform or a smaller package does its job: https://e18e.dev/docs/replacements names it for ${name}.`}`;
}

const REPAIRS: Readonly<Record<string, (message: string, path: string) => string>> = {
	"assist/source/useSortedKeys": (message) =>
		`${message} Sort them by hand: quality fix leaves them, because the order can matter to whoever reads the object.`,
	"format": (message, path) =>
		message.startsWith("Formatter would have printed") ? `Is not formatted. Run \`${["quality fix", path].join(" ").trim()}\`.` : message,
	"lint/correctness/noComponentHookFactories": (message) =>
		`${message} Every call makes a new one, so React loses its state. Move it to module level and pass what it reads as props or arguments.`,
	"lint/correctness/noProcessGlobal": () =>
		"Uses the process global. In Effect code, use an adapters/ module with explicit imports that exposes Effect values: import process from node:process there. Read environment variables with Config instead of process.env, including in adapters/.",
	"lint/nursery/noFloatingPromises": () =>
		"Starts a promise that nothing waits for, so its failure is lost. In Effect code, yield* an Effect instead: an adapters/ module makes one of a library's promise with Effect.tryPromise. In a test, await it.",
	"lint/nursery/noNewArray": () =>
		"new Array() with one argument makes a length or an item, depending on its type. Write Array.from({ length }) or [item].",
	"lint/nursery/noRestrictedDependencies": restrictedDependency,
	"lint/nursery/noUnsafeMemberAccess": (message) => `${message} ${GIVE_A_TYPE}`,
	"lint/nursery/noUnsafeReturn": (message) => `${message} ${GIVE_A_TYPE}`,
	"lint/nursery/noUnsafeTypeAssertion": (message) =>
		`${message} Nothing checks this one. If the value already fits the type, let TypeScript check it: const item: Item = value. Decode data from outside with its Schema, brand a value with the brand's make, and narrow anything else with a type guard.`,
	"lint/nursery/useFormMethod": (message) =>
		`${message} Write method="post", so that what people typed never stands in the address when they send the form before its script is there.`,
	// Biome asks for `export from`, which structure/no-barrel refuses.
	"lint/style/noExportedImports": () =>
		"Exports an import, which gives it a second name. Import it from the module that defines it wherever it is used.",
	// Biome names its strictCase option, which suppressions/biome-overrides does not let a repository turn off.
	"lint/style/useNamingConvention": (message) =>
		message.includes("strictCase") ? `${message} Spell an acronym as a word: HttpClient, userId, parseUrl.` : message,
	"lint/suspicious/noExplicitAny": () => `Writes any, which turns type checking off for everything it touches. ${GIVE_A_TYPE}`,
	"lint/suspicious/noSkippedTests": (message) =>
		`${message} Repair the test, or delete it when it proves nothing. Only a test without its PostgreSQL URL may skip, through postgresTestUrl(name) from @shivaedev/test-sql/server/adapters/postgresTestUrl.ts.`,
};

export function repairMessage({ category, location, message }: Diagnostic): string {
	return REPAIRS[category ?? ""]?.(message, location.path ?? "") ?? message;
}
