import type { Schema } from "effect";
import type { Pieces } from "#ui/draw/pieces.ts";
import type { Fills } from "#ui/types/Fills.ts";
import type { Fields } from "#ui/types/fieldKinds.ts";
import type { Rest } from "#ui/types/Rest.ts";

// What a part of a form gets. Only the form saves, so a `save` in a row would look like one for that row and send them all.
export type PartPieces<F extends Fields, K extends string = never> = SharedPieces<F> & { readonly rest: Rest<F, K> };

// A view that several forms share can't say `rest`: it doesn't know what else the form around it draws.
export type SharedPieces<F extends Fields> = Pick<Pieces<Fills<Schema.Struct.Type<F>>>, "h" | "row" | "set">;
