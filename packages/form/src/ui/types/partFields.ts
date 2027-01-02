import type { Schema } from "effect";
import type { View } from "effect/ui";
import type { Fills } from "#ui/types/Fills.ts";
import type { FormFields } from "#ui/types/FormFields.ts";
import type { Fields } from "#ui/types/fieldKinds.ts";
import type { Look } from "#ui/types/fieldOptions.ts";
import type { IsAny } from "#ui/types/IsAny.ts";
import type { PartPieces } from "#ui/types/PartPieces.ts";
import type { Needed } from "#ui/types/PropsFor.ts";
import type { Always, Left, Piece } from "#ui/types/Shows.ts";

export type Contents = View.Children<never> | View.Content<never, unknown>;
export type Each<C> = C extends readonly unknown[] ? C[number] : C;

// The view of a part, such as a row, a case or a group. It knows its own fields and not where it stands, so one that `viewOf` made fits wherever
// that struct is asked for. Its `set` fills the fields of this part.
export type PartView<F extends Fields, C> = (fields: FormFields<F>, ui: PartPieces<Fills<Schema.Struct.Type<F>>>) => C;

// What a view lacks stands in the type of its label. The label comes first, so this is the one error, in the line of the field and in words.
export type Says<TSaid> = [TSaid] extends [never] ? string : TSaid;
export type Undrawn<F extends Fields, C> = true extends IsAny<Each<C>> | IsAny<View.Requirements<Each<C>>>
	? never
	: `Draw ${Exclude<Needed<F>, Always<C>>} in here too, and not only sometimes. What nobody writes, such as an id, needs a default in the schema`;

interface PartField<P extends string, F extends Fields> {
	(label: "Say after the label which fields it has: (part) => [part.name(…), …]"): Piece<P>;
	<const C extends Contents>(label: Says<Undrawn<F, C>>, view: PartView<F, C>, look?: Look): Piece<P, Left<Each<C>>>;
}
export type MaybeField<P extends string, F extends Fields> = PartField<P, F>;
export type GroupField<P extends string, F extends Fields> = PartField<Needed<F, `${P}.`>, F>;
