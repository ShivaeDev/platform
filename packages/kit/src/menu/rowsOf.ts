import { View } from "effect/ui";
import { ambient } from "#adapters/ambient.ts";
import { trusted } from "#adapters/trusted.ts";
import type { Opening } from "#holding/Drawing.ts";
import type { Press } from "#holding/Press.ts";
import type { Tell } from "#holding/teller.ts";

export interface MenuItem {
	readonly "~MenuItem": true;
}

export interface Item<M = unknown> {
	readonly checked?: boolean | undefined;
	readonly content: readonly View.Node<M, unknown>[] | undefined;
	readonly destructive: boolean;
	readonly href?: string | undefined;
	readonly ids: string;
	readonly inside?: (() => string) | undefined;
	readonly off: boolean;
	readonly opens?: ((opening: Opening) => View.Content<M, unknown>) | undefined;
	readonly press?: ((tell: Tell) => Press) | undefined;
	readonly runs: boolean;
	readonly why: string | undefined;
	readonly words: string;
}

export type Row<M = unknown> = Item<M> | "line";

const told = ambient<Row[] | undefined>(undefined);

export function toldMenu(item: () => Item) {
	told.now()?.push(item());
	return told.now() !== undefined;
}

// A `Dialog` in a menu: its button is the item, and the menu opens it.
export function toldDialog(button: View.Content<unknown, unknown>, dialog: Required<Pick<Item, "inside" | "opens">>) {
	const rows = told.now();
	if (rows === undefined) {
		return false;
	}
	const at = rows.length;
	View.toNode(button);
	const item = rows[at];
	if (item !== undefined && item !== "line") {
		rows[at] = { ...item, ...dialog };
	}
	return true;
}

// What a menu holds is drawn as its items, so a control in one tells what it is and draws nothing itself.
export function rowsOf<M>(holds: View.Children<M, unknown>) {
	const rows: Row[] = [];
	told.within(rows, () => {
		for (const each of holds) {
			const [node] = View.children([each]);
			if (node?._tag === "Element" && node.tag === "hr") {
				rows.push("line");
			}
		}
	});
	return trusted<readonly Row<M>[]>(rows);
}
