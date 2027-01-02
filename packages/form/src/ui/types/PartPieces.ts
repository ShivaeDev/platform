import type { Pieces } from "#ui/draw/pieces.ts";

// What a part of a form gets. Only the form saves, so a `save` in a row would look like one for that row and send them all.
export type PartPieces<TFills> = Pick<Pieces<TFills>, "h" | "row" | "set">;
