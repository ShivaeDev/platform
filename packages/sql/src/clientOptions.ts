import { camelToSnake, snakeToCamel } from "effect/String";

export interface SqlNameTransforms {
	readonly transformJson?: boolean | undefined;
	readonly transformQueryNames?: ((name: string) => string) | undefined;
	readonly transformResultNames?: ((name: string) => string) | undefined;
}

export function clientOptions<TOptions extends object>(
	options: TOptions,
	{ snakeCase = true }: { readonly snakeCase?: boolean } = {},
): TOptions & SqlNameTransforms {
	return {
		...(snakeCase ? { transformJson: false, transformQueryNames: camelToSnake, transformResultNames: snakeToCamel } : {}),
		...options,
	};
}
