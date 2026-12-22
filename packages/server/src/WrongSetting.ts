import { Config, Schema } from "effect";

export class WrongSetting extends Schema.TaggedError<WrongSetting>()("WrongSetting", { message: Schema.String }) {
	// Whoever set the environment reads this line, and a stack would bury it.
	override readonly stack = `${this.name}: ${this.message}`;
}

// The line never holds the value, which may be a secret. A schema's own words may quote it, so only what follows "Expected" is told.
function lineFor(name: string, reason: string) {
	if (reason === "Expected string" || reason === "Missing key") {
		return `${name} is not set`;
	}
	const need = reason.split("Expected ").slice(1).at(-1)?.replace("a string representing ", "");
	return need === undefined || need === "<filter>" || need === "object" ? `${name} is not accepted` : `${name} needs ${need}`;
}

export function wrongSetting<E>(error: E): E | WrongSetting {
	if (!(error instanceof Config.ConfigError) || error.cause._tag !== "SchemaError") {
		return error;
	}
	const [reason = "", place = ""] = error.cause.message.split("\n  at ", 2);
	const [path = ""] = place.split("\n", 1);
	const name = Array.from(path.matchAll(/\["(?<key>[^"]+)"\]/gu), ({ groups }) => groups?.key).join("_");
	return name === "" ? error : new WrongSetting({ message: lineFor(name, reason) });
}
