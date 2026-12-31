import { Config, Effect, type Redacted, Schema } from "effect";

const databaseUrl = Config.schema(
	Schema.Redacted(Schema.String.check(Schema.makeFilter((value) => URL.canParse(value), { expected: "a URL" }))),
	"DATABASE_URL",
);

export function databaseUrlOf(config: { readonly databaseUrl?: Redacted.Redacted<string> | undefined } | undefined) {
	return config?.databaseUrl === undefined ? databaseUrl : Effect.succeed(config.databaseUrl);
}
