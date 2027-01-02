import type { CaseNames, MembersOf } from "#ui/types/CaseFields.ts";
import type { Constant, Fields, ItemOf, Present, StructOf } from "#ui/types/fieldKinds.ts";

export type RowOf<S> =
	ItemOf<Present<S>> extends infer Item extends Fields[string]
		? [StructOf<Item>] extends [never]
			? [CaseNames<Item>] extends [never]
				? never
				: Item
			: Item
		: never;
// Somebody is still writing these rows, so each holds what is right in it so far.
type SoFar<F extends Fields> = { readonly [K in keyof F]?: Held<F[K]> };
export type Held<S extends Fields[string]> = [RowOf<S>] extends [never]
	? [StructOf<S>] extends [never]
		? PartSoFar<S>
		: SoFar<StructOf<S>>
	: RowsSoFar<S> | Exclude<S["Type"], readonly unknown[]>;
type PartSoFar<S extends Fields[string]> = [CaseNames<S>] extends [never]
	? [StructOf<Present<S>>] extends [never]
		? S["Type"]
		: Extract<S["Type"], null | undefined> | SoFar<StructOf<Present<S>>>
	: Extract<S["Type"], null | undefined> | MemberSoFar<MembersOf<S>>;
type MemberSoFar<M> = M extends unknown ? ([StructOf<M>] extends [never] ? never : SoFar<StructOf<M>>) : never;
type RowsSoFar<S> = readonly MemberSoFar<[StructOf<RowOf<S>>] extends [never] ? MembersOf<RowOf<S>> : RowOf<S>>[];

// What the page knows of a new row. The fields it leaves out start empty, with their defaults.
type NewRow<F extends Fields> = { readonly [K in keyof F as true extends Constant<F[K]["Type"]> ? K : never]: F[K]["Type"] } & {
	readonly [K in keyof F]?: Held<F[K]> | undefined;
};
type NewRowOf<M> = M extends unknown ? ([StructOf<M>] extends [never] ? never : NewRow<StructOf<M>>) : never;
export interface Adds<Item> {
	readonly add: (rows: readonly NewRowOf<[StructOf<Item>] extends [never] ? MembersOf<Item> : Item>[]) => never;
}
