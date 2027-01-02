export interface Formatted {
	readonly format: string;
	readonly value: number;
}
export type SheetCell = Date | Formatted | number | string;

export function isFormatted(cell: SheetCell | undefined): cell is Formatted {
	return typeof cell === "object" && "format" in cell;
}
