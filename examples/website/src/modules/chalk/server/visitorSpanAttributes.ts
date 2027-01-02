import { Array as Arr, Order } from "effect";
import type { CreatureLook, LineUpdate, WipeUpdate } from "#modules/chalk/shapes.ts";

// The distinct values of one choice, sorted and joined, so that a save with several paths or petals stays one low-cardinality value.
function distinct(values: readonly (number | string)[]): string {
	return Arr.sort([...new Set(values.map(String))], Order.String).join(" ");
}

// What a visitor's command did, as span attributes that RailQL can group by: tools, colours, sheets, strengths and counts. Never the text a visitor
// wrote, the name of their creature, ids, keys or positions.
export function startLineAttributes({ colour, sheet, strength, tool }: typeof LineUpdate.Type) {
	return {
		"chalk.colour": colour,
		"chalk.sheet": sheet,
		"chalk.strength": strength,
		"chalk.tool": tool,
	};
}

export function drawBatchAttributes(lines: readonly (typeof LineUpdate.Type)[]) {
	return {
		"chalk.lines": lines.length,
		"chalk.lines.done": lines.filter(({ done }) => done).length,
		"chalk.lines.started": lines.filter(({ noteId }) => noteId === null).length,
	};
}

export function lookAttributes({ coat, colour, face, hat, temperament, wings }: typeof CreatureLook.Type) {
	return {
		"chalk.coat": coat,
		"chalk.colour": colour,
		"chalk.face": face,
		"chalk.hat": hat,
		"chalk.temperament": temperament,
		"chalk.wings": wings,
	};
}

export function flowerAttributes(petals: readonly { readonly colour: string }[]) {
	return { "chalk.petal.colours": distinct(petals.map(({ colour }) => colour)), "chalk.petals": petals.length };
}

export function wipeAttributes({ wipedNoteIds, wiperPaths }: typeof WipeUpdate.Type) {
	return {
		...(wiperPaths.length === 0
			? {}
			: {
					"chalk.sheets": distinct(wiperPaths.map(({ sheet }) => sheet)),
					"chalk.strengths": distinct(wiperPaths.map(({ strength }) => strength)),
					"chalk.tools": distinct(wiperPaths.map(({ tool }) => tool)),
				}),
		"chalk.wiped_notes": wipedNoteIds.length,
		"chalk.wiper_paths": wiperPaths.length,
	};
}

export function textAttributes({ colour, sheet }: { readonly colour: string; readonly sheet: string }) {
	return { "chalk.colour": colour, "chalk.sheet": sheet };
}
