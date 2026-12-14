import { Config, Effect, Option } from "effect";
import { refuse } from "#server/release/Refused.ts";

export const setting = Effect.fn("Native.setting")(function* (name: string) {
	return Option.filter(yield* Config.String(name).pipe(Config.option), (value) => value !== "");
});

export const requiredSetting = Effect.fn("Native.requiredSetting")(function* (name: string, what: string) {
	const value = yield* setting(name);
	return Option.isSome(value) ? value.value : yield* refuse(`Set the variable ${name} to ${what}`);
});
