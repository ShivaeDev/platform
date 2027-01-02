import type { View } from "effect/ui";
import type { Drawing } from "#ui/draw/Drawing.ts";
import type { Controls } from "#ui/draw/given.ts";
import type { Pieces } from "#ui/draw/pieces.ts";
import type { ViewMessage } from "#ui/draw/ViewMessage.ts";
import type { Group, Values } from "#ui/schema/Plan.ts";

type Shown = View.Children<ViewMessage, never> | View.Content<ViewMessage> | null;
export type FieldsView = (fields: Controls, ui: Pieces<Values>) => Shown;

// Draws the fields inside a field, as the view says or each by itself. The fields inside can be of every kind again, so their file hands this over.
export type Part = (drawing: Drawing, group: Group, path: string, given: unknown) => Shown;
