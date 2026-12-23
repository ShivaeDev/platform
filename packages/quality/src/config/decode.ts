import { Schema } from "effect";
import { ruleConfiguration } from "#adapters/rule.ts";
import { NonEffectFolders } from "#config/nonEffectFolders.ts";
import { type Decoded, decodeWith } from "#decoded.ts";
import { ExceptionDeclaration } from "#exceptions/declaration.ts";
import type { RegisteredRule } from "#rule.ts";

function isRule(value: unknown): value is RegisteredRule {
	return (
		typeof value === "object"
		&& value !== null
		&& "id" in value
		&& typeof value.id === "string"
		&& "description" in value
		&& typeof value.description === "string"
		&& ruleConfiguration in value
		&& typeof value[ruleConfiguration] === "function"
	);
}

const Setting = Schema.Struct({ options: Schema.optionalKey(Schema.Unknown) });

const LocalRule = Schema.declare(isRule, { expected: "a rule made with defineRule" });

const ConfigInput = Schema.Struct({
	entries: Schema.optionalKey(Schema.Array(Schema.String)),
	exceptions: Schema.optionalKey(Schema.Array(ExceptionDeclaration)),
	local: Schema.optionalKey(Schema.Array(LocalRule)),
	nonEffectFolders: Schema.optionalKey(NonEffectFolders),
	rules: Schema.optionalKey(Schema.Record(Schema.String, Setting)),
	sources: Schema.optionalKey(Schema.Array(Schema.String)),
});

export type ConfigInput = typeof ConfigInput.Type;

export function decodeConfig(value: unknown): Decoded<ConfigInput> {
	return decodeWith(ConfigInput, value);
}
