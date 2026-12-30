import type { ExceptionDeclaration } from "#exceptions/declaration.ts";

// Biome names a rule's domains only in `biome explain`, one rule per process, so the list is kept here and scannerDomains.heavy.spec.ts compares it with the installed Biome.
export const SCANNER_RULES: ReadonlySet<string> = new Set([
	"lint/complexity/useArrayFind",
	"lint/correctness/noPrivateImports",
	"lint/correctness/noUndeclaredDependencies",
	"lint/correctness/noUnresolvedImports",
	"lint/correctness/useImportExtensions",
	"lint/correctness/useJsonImportAttributes",
	"lint/nursery/noArrayDelete",
	"lint/nursery/noArrayReverse",
	"lint/nursery/noBaseToString",
	"lint/nursery/noConvexWrongRuntimeImports",
	"lint/nursery/noDuplicateExports",
	"lint/nursery/noFloatingPromises",
	"lint/nursery/noMeaninglessVoidOperator",
	"lint/nursery/noMisleadingReturnType",
	"lint/nursery/noMisusedPromises",
	"lint/nursery/noMisusedSpread",
	"lint/nursery/noSelfImport",
	"lint/nursery/noTanstackQueryVoidQueryFn",
	"lint/nursery/noUndeclaredClasses",
	"lint/nursery/noUndeclaredCustomProperties",
	"lint/nursery/noUnresolvedDefaultImport",
	"lint/nursery/noUnsafeMemberAccess",
	"lint/nursery/noUnsafePlusOperands",
	"lint/nursery/noUnsafeReturn",
	"lint/nursery/noUnsafeUnaryMinus",
	"lint/nursery/noUnusedClasses",
	"lint/nursery/noUselessDefaultAssignment",
	"lint/nursery/noUselessReExportAll",
	"lint/nursery/noUselessTypeAssertion",
	"lint/nursery/noUselessTypeConversion",
	"lint/nursery/useAsyncPromiseFunction",
	"lint/nursery/useAwaitThenable",
	"lint/nursery/useDisposables",
	"lint/nursery/useExhaustiveSwitchCases",
	"lint/nursery/useIncludes",
	"lint/nursery/useNullishCoalescing",
	"lint/nursery/useRegexpExec",
	"lint/nursery/useStrictBooleanExpressions",
	"lint/nursery/useStringStartsEndsWith",
	"lint/nursery/useValidNamespaceImports",
	"lint/style/useConsistentEnumValueType",
	"lint/suspicious/noDeprecatedImports",
	"lint/suspicious/noImportCycles",
	"lint/suspicious/noUnnecessaryConditions",
	"lint/suspicious/noUntrustedLicenses",
	"lint/suspicious/useArraySortCompare",
]);

export function needsScanner(category: string | undefined): boolean {
	return category !== undefined && SCANNER_RULES.has(category);
}

// One such rule left on makes Biome read the whole repository, also to check a single file.
export const withoutScanner: readonly ExceptionDeclaration[] = [...SCANNER_RULES].map((category) => ({
	files: ["**"],
	reason: "The scanner half checks the rules that need Biome's project scanner.",
	rules: [`biome/${category}`],
}));
