declare const needs: unique symbol;

export interface Column<out R> {
	readonly look: object;
	readonly name: string;
	readonly [needs]?: R;
}
