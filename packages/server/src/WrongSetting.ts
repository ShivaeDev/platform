import { type Config, ConfigProvider, Effect, Predicate, Schema, type SchemaIssue } from "effect";
import { isSensitiveKey, redactText, type SensitiveKey } from "@shivaedev/errors/sensitive.ts";

export class WrongSetting extends Schema.TaggedError<WrongSetting>()("WrongSetting", { message: Schema.String }) {
	override readonly stack = `${this.name}: ${this.message}`;
}

interface Finding {
	readonly leaf: SchemaIssue.Issue;
	readonly path: readonly string[];
	readonly redacted: boolean;
}

function redacts(ast: { readonly annotations?: Schema.Annotations.Annotations | undefined }) {
	const representation = ast.annotations?.representation;
	return Predicate.hasProperty(representation, "id") && representation.id === "effect/schema/Redacted";
}

// A setting is text, and the alternative that reads text follows the one that takes a structure as it is.
function firstFinding(issue: SchemaIssue.Issue, path: readonly string[] = [], redacted = false): Finding {
	switch (issue._tag) {
		case "Pointer":
			return firstFinding(issue.issue, [...path, ...issue.path.filter(Predicate.isString)], redacted);
		case "Encoding":
			return firstFinding(issue.issue, path, redacted || redacts(issue.ast));
		case "Filter":
			return firstFinding(issue.issue, path, redacted);
		case "Composite":
			return firstFinding(issue.issues[0], path, redacted);
		case "AnyOf": {
			const text = issue.issues.at(-1);
			return text === undefined ? { leaf: issue, path, redacted } : firstFinding(text, path, redacted);
		}
		default:
			return { leaf: issue, path, redacted };
	}
}

function needOf({ message }: Schema.SchemaError) {
	const [reason = ""] = message.split("\n  at [", 1);
	const expected = reason.lastIndexOf("Expected ");
	if (expected === -1) {
		return `: ${reason}`;
	}
	const need = reason.slice(expected + "Expected ".length).replace("a string representing ", "");
	return need === "<filter>" ? ", which is not accepted" : `; it needs ${need}`;
}

const settingAt = Effect.fnUntraced(function* (path: readonly string[]) {
	const provider = yield* ConfigProvider.ConfigProvider;
	for (let length = path.length; length > 0; length -= 1) {
		const node = yield* provider.load(path.slice(0, length)).pipe(Effect.orElseSucceed(() => undefined));
		if (node?.value !== undefined) {
			return { name: path.slice(0, length).join("_"), ...(length === path.length ? { held: node.value } : {}) };
		}
	}
	return undefined;
});

// A schema error leaves out the value it refused, so the line reads it again from where the setting came from.
export const wrongSetting = Effect.fnUntraced(function* (error: Config.ConfigError, sensitive: SensitiveKey = isSensitiveKey) {
	if (error.cause._tag !== "SchemaError") {
		return error;
	}
	const { leaf, path, redacted } = firstFinding(error.cause.issue);
	if (path.length === 0) {
		return error;
	}
	const setting = yield* settingAt(path);
	if (setting === undefined && leaf._tag === "InvalidType") {
		return new WrongSetting({ message: `${path.join("_")} is not set` });
	}
	const { held, name } = { held: undefined, name: path.join("_"), ...setting };
	const secret = held === undefined || redacted || sensitive(name) || redactText(held, sensitive) !== held;
	return new WrongSetting({ message: secret ? `${name} has the wrong form` : `${name} holds "${held}"${needOf(error.cause)}` });
});
