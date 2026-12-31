import type { Schema } from "effect";
import type { View } from "effect/ui";
import type { Pieces } from "#ui/draw/pieces.ts";
import type { FormFields } from "#ui/types/FormFields.ts";
import type { Fields } from "#ui/types/fieldKinds.ts";

export type FieldsOf<S extends Schema.Struct<Fields>> = FormFields<S["fields"]>;
export type Ui<S extends Schema.Top> = Pieces<unknown, Partial<S["Type"]>>;

// A view that several forms share, for the fields that their commands have in common.
export function viewOf<S extends Schema.Struct<Fields>, const C extends View.Children<never>, X extends object = Record<never, never>>(
	_schema: S,
	view: (fields: FieldsOf<S>, ui: Ui<S>, page: X) => C,
) {
	return view;
}
