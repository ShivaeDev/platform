import type { Schema } from "effect";
import type { View } from "effect/ui";
import type { Day } from "@shivaedev/kit/calendar/Day.ts";
import type { BrandOf } from "#ui/types/BrandOf.ts";
import type { CaseNames } from "#ui/types/CaseFields.ts";
import type { CasesField } from "#ui/types/caseViews.ts";
import type { Constant, ElementOf, Fields, KindOf, Present, StructOf, Value } from "#ui/types/fieldKinds.ts";
import type { Look } from "#ui/types/fieldOptions.ts";
import type { IsAny } from "#ui/types/IsAny.ts";
import type { Own } from "#ui/types/ownControl.ts";
import type { GroupField, MaybeField } from "#ui/types/partFields.ts";
import type { RowsField } from "#ui/types/RowFields.ts";
import type { RowsByHand } from "#ui/types/RowsByHand.ts";
import type { Adds, Held, RowOf } from "#ui/types/rowsSoFar.ts";
import type { Piece, ShownIn, Shows } from "#ui/types/Shows.ts";
import type { Empty, ItemsField, SingleField } from "#ui/types/SingleField.ts";
import type { IdField, PickedField } from "#ui/types/textFields.ts";

type Inside<C> = View.Requirements<C extends readonly unknown[] ? C[number] : C>;
type Draw<P extends string, T, Kind> = <const C extends View.Content<never, unknown> | View.Children<never>>(
	label: string,
	control: (field: Own<T, [Kind] extends [never] ? "text" : Kind>) => C,
	look?: Look,
) => Piece<P | ShownIn<Inside<C>>, Exclude<Inside<C>, Shows<string>>>;

type Labelled<P extends string, S extends Fields[string], All, Kinds extends string> = [KindOf<S>] extends [never]
	? [Unpicked<P, S, Kinds>] extends [never]
		? Picked<S["Type"], Kinds> extends true
			? PickedField<P, S["Type"], All>
			: Implied<P, S, All, Kinds>
		: IdField<P, S["Type"], All, Unpicked<P, S, Kinds>>
	: (label: NobodyTypes<KindOf<S>>) => Piece<P>;

type Picked<T, Kinds extends string> = [Kinds] extends [never]
	? false
	: IsAny<T> extends true
		? false
		: [Extract<BrandOf<T>, Kinds>] extends [never]
			? false
			: [Value<T>] extends [readonly unknown[]]
				? false
				: true;

type Unpicked<P extends string, S extends Fields[string], Kinds extends string> = P extends `${string}Id`
	? IsAny<S["Type"]> extends true
		? never
		: Exclude<BrandOf<S["Type"]>, Kinds>
	: never;

type NobodyTypes<Kind> = Kind extends `${infer Name} by ${infer Control}` ? `Nobody types a ${Name}: write .draw(label, ${Control})` : never;

// Two fields for one span may be in the wrong order, and nobody sees in them which days are taken. Where the last day may be open, they are two.
type SpanInTwo<F, K> = K extends "from" | "to"
	? F extends { readonly from: { readonly Type: infer From extends Day }; readonly to: { readonly Type: Day } }
		? IsAny<From> extends true
			? false
			: true
		: false
	: false;
type OneField<P extends string> = (
	label: "From one day to another is one field: write days: Days in the payload, from @shivaedev/identity/day.ts",
	...more: readonly unknown[]
) => Piece<P>;

type MaybeStruct<S extends Fields[string]> = [Empty<S>] extends [never] ? never : StructOf<Present<S>>;
type Implied<P extends string, S extends Fields[string], All, K extends string> = [CaseNames<S>] extends [never]
	? [ElementOf<S>] extends [never]
		? [MaybeStruct<S>] extends [never]
			? SingleField<P, S, All>
			: MaybeField<P, MaybeStruct<S>, K>
		: ItemsField<P, S>
	: CasesField<P, S, K>;

type FromFile<P extends string, F extends Fields> = [F] extends [never] ? unknown : { readonly fromFile: RowsField<Piece<P>, F> };

interface Read<out T, out V = T | undefined> {
	readonly theirs: T | null | undefined;
	readonly value: V;
}
export type FormFields<F extends Fields, P extends string = "", All = Schema.Struct.Type<F>, Kinds extends string = never> = {
	readonly [K in keyof F & string as true extends Constant<F[K]["Type"]> ? never : K]: IsAny<F[K]> extends true
		? F[K]
		: [StructOf<F[K]>] extends [never]
			? ([RowOf<F[K]>] extends [never]
					? SpanInTwo<F, K> extends true
						? OneField<`${P}${K}`>
						: Labelled<`${P}${K}`, F[K], All, Kinds>
					: FromFile<`${P}${K}`, StructOf<RowOf<F[K]>>> & Adds<RowOf<F[K]>> & RowsByHand<`${P}${K}`, RowOf<F[K]>, Kinds>) & {
					readonly draw: Draw<`${P}${K}`, F[K]["Type"], KindOf<F[K]>>;
				} & ([RowOf<F[K]>] extends [never] ? Read<F[K]["Type"]> : Read<F[K]["Type"], Held<F[K]>>)
			: FormFields<StructOf<F[K]>, `${P}${K}.`, All, Kinds> & GroupField<`${P}${K}`, StructOf<F[K]>, Kinds>;
};
