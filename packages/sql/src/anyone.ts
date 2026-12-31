import * as Statement from "effect/sql/Statement";

// Stands where a person's id would stand, in a filter and in SQL. The rows may be anyone's, because something else bounds the list or nothing has to.
export interface Anyone extends Statement.Fragment {
	readonly _tag: "Anyone";
}

export const anyone: Anyone = { ...Statement.fragment([Statement.literal("true")]), _tag: "Anyone" };
