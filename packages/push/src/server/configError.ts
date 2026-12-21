import { Config, Schema, SchemaIssue } from "effect";

// The refusal names the variable but carries no input, so a key never reaches the error.
export function configError(name: string, expected: string) {
	return new Config.ConfigError(new Schema.SchemaError(new SchemaIssue.Pointer([name], new SchemaIssue.InvalidValue({ expected }))));
}
