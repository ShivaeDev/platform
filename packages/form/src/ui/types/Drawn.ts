import type { BrandOf } from "#ui/types/BrandOf.ts";
import type { CaseFields, CaseNames } from "#ui/types/CaseFields.ts";
import type { IsDay, IsDays } from "#ui/types/dayFields.ts";
import type { Choice, Constant, ElementOf, Fields, IsText, KindOf, Present, StructOf, Value } from "#ui/types/fieldKinds.ts";
import type { IsMoment, IsSecret } from "#ui/types/fieldOptions.ts";
import type { IsAny } from "#ui/types/IsAny.ts";
import type { Needed } from "#ui/types/PropsFor.ts";
import type { RowOf } from "#ui/types/rowsSoFar.ts";

type PagesOwn = "deleted" | "id" | "version";
type PointsElsewhere = `${string}Id` | `${string}Ids`;
// The names of a secret, in small letters. Its text would stand there for everybody to read.
type Secret = `${string}${"passphrase" | "password" | "secret" | "token"}${string}`;
type Picked<S extends Fields[string], K extends string> = [BrandOf<S["Type"]> | BrandOf<ElementOf<S>>] extends [infer B]
	? [B] extends [never]
		? false
		: B extends K
			? true
			: false
	: false;

type Simple<T> =
	IsAny<T> extends true
		? false
		: IsMoment<T> extends true
			? false
			: IsSecret<T> extends true
				? false
				: IsDays<T> extends true
					? false
					: IsText<Value<T>> extends true
						? true
						: Choice<Value<T>>;
type AllOf<F extends Fields, K extends string> = [Needed<F>] extends [Drawn<F, K>] ? true : false;
type AllCases<S, K extends string> = false extends {
	[V in CaseNames<S>]: CaseFields<S, V> extends infer F extends Fields ? AllOf<F, K> : false;
}[CaseNames<S>]
	? false
	: true;
type PartDraws<S extends Fields[string], K extends string> = [StructOf<S>] extends [never]
	? [CaseNames<S>] extends [never]
		? [StructOf<Present<S>>] extends [never]
			? false
			: AllOf<StructOf<Present<S>>, K>
		: AllCases<S, K>
	: AllOf<StructOf<S>, K>;

type IsElsewhere<Name extends string, S extends Fields[string], T = [ElementOf<S>] extends [never] ? S["Type"] : ElementOf<S>> =
	IsText<Value<T>> extends true
		? IsDay<T> extends true
			? false
			: [BrandOf<T>] extends [never]
				? Name extends PointsElsewhere
					? true
					: Lowercase<Name> extends Secret
						? true
						: false
				: true
		: false;
type IsOneControl<S extends Fields[string]> = [ElementOf<S>] extends [never]
	? Simple<S["Type"]>
	: ElementOf<S> extends boolean
		? false
		: Simple<ElementOf<S>>;
type DrawsItself<Name extends string, S extends Fields[string], K extends string> = Name extends PagesOwn
	? false
	: IsElsewhere<Name, S> extends true
		? Picked<S, K>
		: [KindOf<S>] extends [never]
			? [RowOf<S>] extends [never]
				? [CaseNames<S> | StructOf<Present<S>>] extends [never]
					? IsOneControl<S>
					: PartDraws<S, K>
				: PartDraws<RowOf<S>, K>
			: false;

// The fields that a form draws without a word from the view, by their paths. What is missing here stands in the type of the form as something
// that the page hands over.
export type Drawn<F extends Fields, K extends string = never, P extends string = ""> = {
	[Name in keyof F & string]: Constant<F[Name]["Type"]> extends true
		? never
		: [StructOf<F[Name]>] extends [never]
			? DrawsItself<Name, F[Name], K> extends true
				? `${P}${Name}`
				: never
			: Drawn<StructOf<F[Name]>, K, `${P}${Name}.`>;
}[keyof F & string];
