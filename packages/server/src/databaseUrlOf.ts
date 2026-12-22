import { Config, Effect, type Redacted, Schema } from "effect";
import { wrongSetting } from "#WrongSetting.ts";

const databaseUrl = Config.schema(
	Schema.Redacted(Schema.String.check(Schema.makeFilter((value) => URL.canParse(value), { expected: "a URL" }))),
	"DATABASE_URL",
);

export function databaseUrlOf(config: { readonly databaseUrl?: Redacted.Redacted<string> | undefined } | undefined) {
	return config?.databaseUrl === undefined ? Effect.mapError(databaseUrl, wrongSetting) : Effect.succeed(config.databaseUrl);
}
