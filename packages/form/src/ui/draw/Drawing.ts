import type { Component, View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Said } from "@shivaedev/kit/Said.ts";
import type { formCore } from "#ui/core/form.ts";
import type { Asks } from "#ui/draw/asks.ts";
import type { ViewMessage } from "#ui/draw/ViewMessage.ts";
import type { From } from "#ui/from.ts";
import type { Group, Plan, Values } from "#ui/schema/Plan.ts";
import type { Drawn } from "#ui/state/Drawn.ts";

export type FormParts = Omit<Component.Headless.Parts<ReturnType<typeof formCore>["Form"]>, "again" | "atFirst">;

// `scope` is the struct whose fields `sets` may fill, which is the nearest case or the whole form.
export interface Drawing {
	readonly answer: Asks["answer"];
	readonly byItself?: boolean;
	readonly drawn: Drawn;
	readonly form: FormParts;
	readonly h: Html.H<ViewMessage>;
	readonly picks: ReadonlyMap<string, () => From<unknown, unknown>>;
	readonly row?: string;
	readonly scope: { readonly group: Group; readonly prefix: string };
}

export type Sets = (value: unknown) => Values;

export interface Options {
	readonly autocomplete?: string | undefined;
	readonly enter?: "saves" | undefined;
	readonly follows?: unknown;
	readonly hint?: Said;
	readonly label?: "hidden";
	readonly looks?: ((value: unknown) => string | View.Children<ViewMessage, never> | View.Content<ViewMessage, never>) | undefined;
	// The word for nobody, where the kind of value says how it is picked.
	readonly null?: string | undefined;
	readonly placeholder?: string | undefined;
	readonly sets?: Sets | undefined;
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
