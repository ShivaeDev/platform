import type * as Atom from "effect/reactivity/Atom";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { ForSignedIn, NeedsContract } from "#ui/needs.ts";
import type { Around } from "#ui/pages.ts";
import type { SendCommand } from "#ui/SendCommand.ts";

export type PartNeeds = Around | ForSignedIn | NeedsContract<string> | SendCommand;

export interface AppPart<out R = never> {
	readonly beforeSignOut?: Atom.AtomResultFn<void, unknown, unknown>;
	// Stands beside every page, such as a dialog that opens by itself.
	readonly beside?: (h: Html.H<never>) => View.Content<never, R>;
	// Stands below what `failure` says when a whole page broke, also for visitors.
	readonly besideCrash?: <M>(h: Html.H<M>, crash: string) => View.Content<M, R>;
	readonly warm?: readonly Atom.Atom<unknown>[];
}
