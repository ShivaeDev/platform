import { Schema } from "effect";
import type { Finding } from "#rule.ts";

const ReportSymbol = Schema.Struct({ line: Schema.optional(Schema.Number), name: Schema.String });
const Issue = Schema.Struct({
	catalog: Schema.optional(Schema.Array(ReportSymbol)),
	dependencies: Schema.optional(Schema.Array(ReportSymbol)),
	devDependencies: Schema.optional(Schema.Array(ReportSymbol)),
	exports: Schema.optional(Schema.Array(ReportSymbol)),
	file: Schema.String,
	files: Schema.optional(Schema.Array(ReportSymbol)),
	nsExports: Schema.optional(Schema.Array(ReportSymbol)),
	nsTypes: Schema.optional(Schema.Array(ReportSymbol)),
	optionalPeerDependencies: Schema.optional(Schema.Array(ReportSymbol)),
	subpaths: Schema.optional(Schema.Array(ReportSymbol)),
	types: Schema.optional(Schema.Array(ReportSymbol)),
});
const Report = Schema.Struct({ issues: Schema.Array(Issue) });

const REPAIRS = [
	["catalog", "Unused catalog entry. Remove it from the workspace file or reference it with `catalog:`"],
	["dependencies", "Unused dependency. Remove it from the package manifest if it is no longer needed"],
	["devDependencies", "Unused development dependency. Remove it from the package manifest if it is no longer needed"],
	["exports", "Unused export. Remove the export or use it from an entry point"],
	["files", "Unused file. Remove it or reach it from a declared entry point"],
	["nsExports", "Unused namespace export. Remove the export or use it from an entry point"],
	["nsTypes", "Unused namespace type. Remove the export or use it from an entry point"],
	["optionalPeerDependencies", "Unused optional peer dependency. Remove it from the package manifest if it is no longer needed"],
	["subpaths", "Unused subpath import. Remove the `#` entry from the package manifest's imports or import a module through it"],
	["types", "Unused exported type. Remove the export or use it from an entry point"],
] as const;

export const KNIP_ISSUES = REPAIRS.map(([kind]) => kind);

export function knipFindings(stdout: string): readonly Finding[] {
	const report = Schema.decodeUnknownSync(Schema.fromJsonString(Report))(stdout);
	// knip lists files in the order its directory crawl finishes, which varies between runs.
	return report.issues
		.toSorted((left, right) => left.file.localeCompare(right.file))
		.flatMap((issue) =>
			REPAIRS.flatMap(([kind, repair]) => {
				const symbols = issue[kind];
				return (symbols ?? []).map((symbol) => ({
					file: issue.file,
					line: symbol.line,
					message: `${repair}: ${symbol.name}.`,
					subject: `${kind}:${symbol.name}`,
				}));
			}),
		);
}
