import { Schema } from "effect";

export const Declaration = Schema.Struct({
	includes: Schema.NonEmptyArray(Schema.NonEmptyString),
	reason: Schema.String.check(Schema.isPattern(/\S/u, { expected: "a reason that says why the scope needs the rule weakened" })),
	rule: Schema.NonEmptyString,
});

export type Declaration = typeof Declaration.Type;

export function scoped(base: string, glob: string): string {
	const { negation = "", path = glob } = /^(?<negation>!*)(?<path>.*)$/u.exec(glob)?.groups ?? {};
	return base === "" ? glob : `${negation}${base}/${path}`;
}

export function scopeText(includes: readonly string[]): string {
	return includes.map((glob) => `"${glob}"`).join(", ");
}
