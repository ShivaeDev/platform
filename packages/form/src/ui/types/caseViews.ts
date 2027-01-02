import type { CaseFields, CaseNames } from "#ui/types/CaseFields.ts";
import type { Fields, Open } from "#ui/types/fieldKinds.ts";
import type { Look } from "#ui/types/fieldOptions.ts";
import type { Needed } from "#ui/types/PropsFor.ts";
import type { Contents, PartView, Says, Undrawable, Undrawn } from "#ui/types/partFields.ts";
import type { Each, Left, Piece } from "#ui/types/Shows.ts";

type IsEmpty<S, V> = CaseFields<S, V> extends infer F extends Fields ? ([Needed<F>] extends [never] ? true : false) : false;
type DrawsItself<S, V, K extends string> =
	CaseFields<S, V> extends infer F extends Fields ? ([Undrawable<F, K>] extends [never] ? true : false) : false;
type Asked<S, V, C, K extends string> = readonly [label: Says<Undrawn<CaseFields<S, V>, C>>, view: PartView<CaseFields<S, V>, C, K>];
export type CaseViews<S, C, K extends string> = {
	readonly [V in keyof C]: V extends "null"
		? string
		: V extends CaseNames<S>
			? DrawsItself<S, V, K> extends true
				? [keyof CaseFields<S, V>] extends [never]
					? string
					: Asked<S, V, C[V], K> | string
				: Asked<S, V, C[V], K>
			: `The schema has no case ${V & string}`;
};
// A case that the view says nothing of draws itself, unless it asks for something that no form can guess.
type NoCase<S, TMissing, K extends string> = TMissing extends "null"
	? never
	: CaseFields<S, TMissing> extends infer F extends Fields
		? [Undrawable<F, K>] extends [never]
			? never
			: `Write the case ${TMissing & string} as well: { ${TMissing & string}: ["…", (fields) => […]] }`
		: never;
export type CasesLabel<S, TNames, C, K extends string> = Says<Exclude<TNames, keyof C> extends infer TMissing ? NoCase<S, TMissing, K> : never>;
export type CaseContents<S> = { readonly [V in CaseNames<S>]?: IsEmpty<S, V> extends true ? unknown : Contents | null } & { readonly null?: unknown };
// A case that is only its word leaves `C` at what it may be at most, and needs nothing.
type LeftInCase<S, V, TContents> = [keyof CaseFields<S, V>] extends [never] ? never : [Contents] extends [TContents] ? never : Left<Each<TContents>>;
export type LeftInCases<S, C> = { [V in Exclude<keyof C, "null">]: LeftInCase<S, V, C[V]> }[Exclude<keyof C, "null">];

export type CasesField<P extends string, S extends Fields[string], K extends string> = <const C extends CaseContents<S> = Record<never, never>>(
	label?: CasesLabel<S, CaseNames<S> | Open<S>, C, K> | Look,
	cases?: CaseViews<S, C, K>,
	look?: Look,
) => Piece<P, LeftInCases<S, C>>;
