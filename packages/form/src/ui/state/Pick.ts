import { Schema } from "effect";
import { Values } from "#ui/schema/Plan.ts";

// What a person picked in a control that is no part of the form itself, such as a calendar. Like typed text it is forgotten once its field has
// left the screen, which what a page fills in is not.
export const Pick = Schema.Struct({ also: Values, path: Schema.String, value: Schema.Unknown });
export type Pick = typeof Pick.Type;
