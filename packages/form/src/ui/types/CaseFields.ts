import type { Schema } from "effect";
import type { Bare, Constant, Fields, Present, StructOf } from "#ui/types/fieldKinds.ts";

export type MembersOf<S> =
	Bare<S> extends { readonly members: readonly (infer Member)[] }
		? Member extends Schema.Null | Schema.Undefined
			? never
			: [MembersOf<Member>] extends [never]
				? Member
				: MembersOf<Member>
		: Bare<S> extends { readonly cases: infer C }
			? C[keyof C]
			: never;
type AnyFields<Member> = (Member extends unknown ? (fields: StructOf<Member>) => void : never) extends (fields: infer All) => void ? All : never;
type SomeOpen<Member, K> = Member extends unknown
	? K extends keyof StructOf<Member>
		? Constant<StructOf<Member>[K]["Type"]> extends true
			? false
			: true
		: true
	: never;
type Tags<Member> = { [K in keyof AnyFields<Member>]: SomeOpen<Member, K> extends false ? K : never }[keyof AnyFields<Member>] & string;
type TagOf<Member> = "_tag" extends Tags<Member> ? "_tag" : "kind" extends Tags<Member> ? "kind" : Tags<Member>;
type CaseOf<Member, Tag extends string, V> = Member extends unknown
	? StructOf<Member>[Tag]["Type"] extends V
		? Omit<StructOf<Member>, Tag>
		: never
	: never;

export type CaseFields<S, V> = CaseOf<MembersOf<S>, TagOf<MembersOf<S>>, V>;
// Beside a value that is no group of fields, such as a word or a span of days, a case has nothing that tells it apart.
type Alone<Member> = Member extends unknown ? ([StructOf<Member>] extends [never] ? true : never) : never;
export type CaseNames<S> = [Alone<MembersOf<S>>] extends [never] ? ([StructOf<Present<S>>] extends [never] ? NamesOf<S> : never) : never;
type NamesOf<S> = {
	[Tag in TagOf<MembersOf<S>>]: MembersOf<S> extends infer M ? (M extends unknown ? StructOf<M>[Tag]["Type"] : never) : never;
}[TagOf<MembersOf<S>>] &
	string;

type Begun<F extends Fields> = {
	readonly [K in keyof F as Constant<F[K]["Type"]> extends true ? K : never]: F[K]["Type"];
} & {
	readonly [K in keyof F as Constant<F[K]["Type"]> extends true ? never : K]?: F[K]["Type"] | null | undefined;
};
type Cases<Member> = Member extends unknown ? Begun<StructOf<Member>> : never;
// What a field starts with. A form may choose a case and leave its fields to the person.
export type Start<S extends Fields[string]> = [MembersOf<S>] extends [never]
	? S["Type"]
	: [StructOf<MembersOf<S>>] extends [never]
		? S["Type"]
		: S["Type"] | Cases<MembersOf<S>>;
