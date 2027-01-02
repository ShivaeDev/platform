import type { Schema } from "effect";
import type { View } from "effect/ui";
import type { Drawn } from "#ui/types/Drawn.ts";
import type { FormFields } from "#ui/types/FormFields.ts";
import type { Fields } from "#ui/types/fieldKinds.ts";
import type { Look } from "#ui/types/fieldOptions.ts";
import type { IsAny } from "#ui/types/IsAny.ts";
import type { PartPieces } from "#ui/types/PartPieces.ts";
import type { Needed } from "#ui/types/PropsFor.ts";
import type { First } from "#ui/types/Recorded.ts";
import type { Always, Each, Left, Piece, RestsIn, SaysTwice, Twice } from "#ui/types/Shows.ts";

export type Contents = View.Children<never> | View.Content<never, unknown>;

// The view of a part, such as a row, a case or a group. It knows its own fields and not where it stands, so one that `viewOf` made fits wherever
// that struct is asked for. Its `set` fills the fields of this part.
export type PartView<F extends Fields, C, K extends string = never> = (
	fields: FormFields<F, "", Schema.Struct.Type<F>, K>,
	ui: PartPieces<F, K>,
) => C;

// What a view lacks stands in the type of its label. The label comes first, so this is the one error, in the line of the field and in words.
export type Says<TSaid> = [TSaid] extends [never] ? string : TSaid;
export type Undrawn<F extends Fields, C> = true extends IsAny<Each<C>> | IsAny<View.Requirements<Each<C>>>
	? never
	: [Exclude<First<RestsIn<C>>, keyof F>] extends [never]
		? [Twice<C>] extends [never]
			? `Draw ${Exclude<Needed<F>, Always<C>>} in here too. What nobody writes, or only sometimes, needs a default in the schema`
			: SaysTwice<Twice<C>>
		: "This rest is of the form around it: take the one of this part, (part, { rest }) => […]";

export type Undrawable<F extends Fields, K extends string, TBefore extends string = ""> =
	Exclude<Needed<F>, Drawn<F, K>> extends infer TLeft
		? [TLeft] extends [never]
			? never
			: `Nobody types ${TLeft & string}: say after the label which fields it has: ${TBefore}(part) => [part.${TLeft & string}(…), rest()]`
		: never;
interface PartField<P extends string, F extends Fields, K extends string> {
	(label?: Look | Says<Undrawable<F, K>>): Piece<P>;
	<const C extends Contents>(label: Says<Undrawn<F, C>>, view: PartView<F, C, K>, look?: Look): Piece<P, Left<Each<C>>>;
}
export type MaybeField<P extends string, F extends Fields, K extends string> = PartField<P, F, K>;
export type GroupField<P extends string, F extends Fields, K extends string> = PartField<Needed<F, `${P}.`>, F, K>;
