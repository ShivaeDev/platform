import { Config, Effect, Redacted, Schema } from "effect";
import { WrongSetting, wrongSetting } from "#WrongSetting.ts";

const databaseUrl = Config.schema(
	Schema.Redacted(Schema.String.check(Schema.makeFilter((value) => URL.canParse(value), { expected: "a URL" }))),
	"DATABASE_URL",
);

export const databaseUrlOf = Effect.fnUntraced(function* (config: { readonly databaseUrl?: Redacted.Redacted<string> | undefined } | undefined) {
	if (config?.databaseUrl === undefined) {
		return yield* Effect.catch(databaseUrl, (error) => Effect.flatMap(wrongSetting(error), Effect.fail));
	}
	if (!URL.canParse(Redacted.value(config.databaseUrl))) {
		return yield* new WrongSetting({ message: "config.databaseUrl has the wrong form" });
	}
	return config.databaseUrl;
});
