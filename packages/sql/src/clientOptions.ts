import { camelToSnake, snakeToCamel } from "effect/String";

export interface SqlNameTransforms {
	readonly transformQueryNames?: ((name: string) => string) | undefined;
	readonly transformResultNames?: ((name: string) => string) | undefined;
}

export function clientOptions<TOptions extends object>(options: TOptions): TOptions & SqlNameTransforms & { readonly transformJson: false } {
	return {
		// Native PgClient applies the name transforms to the keys inside json values unless transformJson is false.
		transformJson: false,
		transformQueryNames: camelToSnake,
		transformResultNames: snakeToCamel,
		...options,
	};
}
