import type { View } from "effect/ui";
import type { Drawn } from "#ui/types/Drawn.ts";
import type { FormFields } from "#ui/types/FormFields.ts";
import type { Fields, StructOf } from "#ui/types/fieldKinds.ts";
import type { IsAny } from "#ui/types/IsAny.ts";
import type { Needed } from "#ui/types/PropsFor.ts";
import type { ByRest, InRest, Left, Nothing, Piece, ShownIn } from "#ui/types/Shows.ts";

// What the view says of a field that it leaves in its place: its words, or what stands there instead, which may be nothing.
export type Said<F extends Fields> = { readonly [Name in keyof F]?: unknown };
type Under<Name> = Name extends string ? Name | `${Name}.${string}` : never;
type Inside<F extends Fields, Name extends keyof F & string> = [StructOf<F[Name]>] extends [never] ? Name : Needed<StructOf<F[Name]>, `${Name}.`>;
type Told<F extends Fields, O> = {
	[Name in keyof O]: [Extract<O[Name], Nothing>] extends [never]
		? O[Name] extends string
			? Name extends keyof F & string
				? ByRest<Inside<F, Name>>
				: never
			: ShownIn<View.Requirements<O[Name]>>
		: never;
}[keyof O];
// A tuple, because words and a literal would make the whole record `never`, and the error would name none of its fields.
type Wrong<TWords extends string> = readonly [TWords];
type WordsFor<F extends Fields, K extends string, Name extends keyof F & string> = Name extends keyof FormFields<F>
	? FormFields<F, "", unknown, K>[Name] extends (label: string) => unknown
		? unknown
		: Wrong<`Words alone don't draw ${Name}: write ${Name}: fields.${Name}(…)`>
	: unknown;
type PieceFor<Name extends string, TNeeds> = true extends IsAny<TNeeds> ? unknown : Draws<Name, ShownIn<TNeeds>>;
type Draws<Name extends string, TShown> = [TShown] extends [never]
	? Wrong<`This draws no field: write ${Name}: fields.${Name}(…), or false for none`>
	: [TShown] extends [Under<Name>]
		? unknown
		: Wrong<`This draws another field: write ${Name}: fields.${Name}(…)`>;
type Fits<F extends Fields, K extends string, O> = {
	readonly [Name in keyof O]: Name extends keyof F & string
		?
				| ([Extract<O[Name], string>] extends [never] ? never : WordsFor<F, K, Name>)
				| ([Exclude<O[Name], Nothing | string>] extends [never]
						? never
						: PieceFor<Name, View.Requirements<Exclude<O[Name], Nothing | string>>>) extends infer TSaid
			? [TSaid] extends [never]
				? unknown
				: TSaid
			: never
		: Wrong<"The command has no such field">;
};

export type Rest<F extends Fields, K extends string = never> = <const O extends Said<F> = Record<never, never>>(
	said?: O & Fits<F, K, O>,
) => Piece<ByRest<Exclude<Drawn<F, K>, Under<keyof O>>> | InRest<Extract<Told<F, O>, string>>, Left<O[keyof O]>>;
