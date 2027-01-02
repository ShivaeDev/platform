import type { CaseFields, CaseNames } from "#ui/types/CaseFields.ts";
import type { Fields, Open } from "#ui/types/fieldKinds.ts";
import type { Look } from "#ui/types/fieldOptions.ts";
import type { Needed } from "#ui/types/PropsFor.ts";
import type { Contents, Each, PartView, Says, Undrawn } from "#ui/types/partFields.ts";
import type { Left, Piece } from "#ui/types/Shows.ts";

// What a case asks for nothing of may be its word alone, such as one that holds only a made up id.
type IsEmpty<S, V> = CaseFields<S, V> extends infer F extends Fields ? ([Needed<F>] extends [never] ? true : false) : false;
type Asked<S, V, C> = readonly [label: Says<Undrawn<CaseFields<S, V>, C>>, view: PartView<CaseFields<S, V>, C>];
export type CaseViews<S, C> = {
	readonly [V in keyof C]: V extends "null"
		? string
		: V extends CaseNames<S>
			? IsEmpty<S, V> extends true
				? [keyof CaseFields<S, V>] extends [never]
					? string
					: Asked<S, V, C[V]> | string
				: Asked<S, V, C[V]>
			: `The schema has no case ${V & string}`;
};
type NoCase<S, TMissing> = TMissing extends "null"
	? 'Say what it is called when nothing is chosen: { null: "None" }'
	: IsEmpty<S, TMissing> extends true
		? `Write the case ${TMissing & string} as well: { ${TMissing & string}: "…" }`
		: `Write the case ${TMissing & string} as well: { ${TMissing & string}: ["…", (fields) => […]] }`;
export type CasesLabel<S, TNames, C> = Says<Exclude<TNames, keyof C> extends infer TMissing ? NoCase<S, TMissing> : never>;
export type CaseContents<S> = { readonly [V in CaseNames<S>]?: IsEmpty<S, V> extends true ? unknown : Contents | null } & { readonly null?: unknown };
export type LeftInCases<S, C> = { [V in Exclude<keyof C, "null">]: [keyof CaseFields<S, V>] extends [never] ? never : Left<Each<C[V]>> }[Exclude<
	keyof C,
	"null"
>];

export type CasesField<P extends string, S extends Fields[string]> = <const C extends CaseContents<S>>(
	label: CasesLabel<S, CaseNames<S> | Open<S>, C>,
	cases: CaseViews<S, C>,
	look?: Look,
) => Piece<P, LeftInCases<S, C>>;
