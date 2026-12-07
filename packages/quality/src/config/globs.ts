import { Effect, IgnoreFile, PathFilter, Schema } from "effect";

const GlobDeclaration = Schema.Struct({
	glob: Schema.NonEmptyString,
	reason: Schema.String.check(Schema.isPattern(/\S/u, { expected: "a reason for this glob" })),
});

export const GlobDeclarations = Schema.Array(GlobDeclaration).pipe(Schema.withDecodingDefaultKey(Effect.succeed([])));

type GlobOptions = Readonly<Record<string, readonly (typeof GlobDeclaration.Type)[]>>;

export function globPatterns(declarations: readonly (typeof GlobDeclaration.Type)[]): readonly string[] {
	return declarations.map(({ glob }) => glob);
}

// Naming and suite options take gitignore patterns, read in order as the lines of one .gitignore file.
export function gitignoreGlobs(patterns: readonly string[]): PathFilter.PathFilter {
	return IgnoreFile.gitignore(patterns.join("\n"));
}

// A negated glob such as "!src/keep.ts" matches the files it re-includes.
function matchesGitignoreGlob(file: string, glob: string): boolean {
	return PathFilter.match(IgnoreFile.gitignore(glob), file)._tag !== "None";
}

export function validateGlobs(
	{ files, options }: { readonly files: readonly string[]; readonly options: GlobOptions },
	matches: (file: string, glob: string) => boolean = matchesGitignoreGlob,
): readonly string[] {
	return Object.entries(options).flatMap(([option, declarations]) =>
		declarations.flatMap(({ glob }, index) =>
			files.some((file) => matches(file, glob)) ? [] : [`${option}.${index}.glob: "${glob}" matches no current file. Remove the stale glob.`],
		),
	);
}
