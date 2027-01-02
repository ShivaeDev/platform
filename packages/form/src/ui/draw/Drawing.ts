import type { Component, View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Said } from "@shivaedev/kit/Said.ts";
import type { Suggests } from "@shivaedev/kit/suggesting/Suggests.ts";
import type { formCore } from "#ui/core/form.ts";
import type { ViewMessage } from "#ui/draw/ViewMessage.ts";
import type { Group, Plan, Values } from "#ui/schema/Plan.ts";
import type { Marked } from "#ui/schema/takenAmong.ts";
import type { Drawn } from "#ui/state/Drawn.ts";

export type FormParts = Omit<Component.Headless.Parts<ReturnType<typeof formCore>["Form"]>, "again" | "atFirst">;

// `scope` is the struct whose fields `sets` may fill, which is the nearest case or the whole form.
export interface Drawing {
	readonly drawn: Drawn;
	readonly entry?: string;
	readonly form: FormParts;
	readonly h: Html.H<ViewMessage>;
	// The list that the fields stand in a row of, and what tells its rows apart where the schema says that they have to differ.
	readonly list?: { readonly at: string; readonly marked: Marked | undefined; readonly own: number; readonly path: string };
	readonly readOnly: boolean;
	readonly row?: string;
	readonly scope: { readonly group: Group; readonly prefix: string };
}

export type Sets = (value: unknown) => Values;

export interface Options {
	readonly autocomplete?: string | undefined;
	readonly enter?: "saves" | undefined;
	readonly hint?: Said;
	readonly label?: "hidden";
	readonly looks?: ((value: unknown) => string | View.Children<ViewMessage, never> | View.Content<ViewMessage, never>) | undefined;
	readonly placeholder?: string | undefined;
	readonly sets?: Sets | undefined;
	readonly suggests?: Suggests | undefined;
	readonly taken?: readonly unknown[] | undefined;
	readonly today?: string | undefined;
	readonly zone?: string;
}

export interface Drawable {
	readonly label: string;
	readonly options: Options;
	readonly path: string;
	readonly plan: Plan;
}
