export function combinations<T>(columns: readonly (readonly T[])[]): readonly (readonly T[])[] {
	return columns.reduce<readonly (readonly T[])[]>((rows, values) => rows.flatMap((row) => values.map((value) => [...row, value])), [[]]);
}
