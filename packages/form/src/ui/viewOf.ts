import type { Schema } from "effect";
import type { View } from "effect/ui";
import type { Fills } from "#ui/types/Fills.ts";
import type { FormFields } from "#ui/types/FormFields.ts";
import type { Fields } from "#ui/types/fieldKinds.ts";
import type { PartPieces } from "#ui/types/PartPieces.ts";

export type FieldsOf<S extends Schema.Struct<Fields>> = FormFields<S["fields"]>;
export type Ui<S extends Schema.Struct<Fields>> = PartPieces<Fills<S["fields"]>>;

// A view of these fields for wherever a schema asks for them: in several forms, in a group and in each row of a list.
export function viewOf<S extends Schema.Struct<Fields>, const C extends View.Children<never> | View.Content<never, unknown>>(
	_schema: S,
	view: (fields: FieldsOf<S>, ui: Ui<S>) => C,
) {
	return view;
}
