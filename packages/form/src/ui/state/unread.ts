import type { Values } from "#ui/schema/Plan.ts";
import { itemsIn } from "#ui/schema/valuesIn.ts";
import type { Drawn } from "#ui/state/Drawn.ts";

// A file that can't be sent yet says why in place of its rows.
export function unread({ files, names }: Drawn, typed: Values, row: Values) {
	return Object.fromEntries(
		[...files]
			.filter(([path]) => names.has(path))
			.flatMap(([path, must]) => {
				const held = typed[path];
				if (typeof held === "string") {
					return [[path, held]];
				}
				return must && itemsIn(held).length === 0 && !(path in row) ? [[path, "Choose a file"]] : [];
			}),
	);
}
