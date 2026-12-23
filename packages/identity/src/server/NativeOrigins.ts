import { Config, Effect, Schema } from "effect";

export const NativeOrigins = Schema.Array(
	Schema.String.check(
		Schema.makeFilter((origin) => {
			const url = URL.canParse(origin) ? new URL(origin) : undefined;
			const authority = url?.origin === "null" ? `${url.protocol}//${url.host}` : url?.origin;
			return (
				(url !== undefined && url.host !== "" && !origin.includes("*") && authority === origin)
				|| `nativeOrigins names "${origin}". Name each origin in full, such as "capacitor://localhost", without a path or a "*".`
			);
		}),
	),
).pipe(Schema.brand("NativeOrigins"));

export type NativeOrigins = typeof NativeOrigins.Type;

export const declaredNativeOrigins = Effect.fnUntraced(function* (origins: readonly string[] | undefined) {
	if (origins === undefined) {
		return undefined;
	}
	return yield* Schema.decodeUnknownEffect(NativeOrigins)(origins).pipe(Effect.mapError((cause) => new Config.ConfigError(cause)));
});
