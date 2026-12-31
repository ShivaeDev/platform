import { Context, Option, Predicate, Schema } from "effect";
import { type AgUiSchema, Tool } from "effect/ai";
import type { Call } from "#Said.ts";
import { asJson } from "#talk/asJson.ts";
import type { CallPart } from "#talk/Talk.ts";

const readJson = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Unknown));

function textOf(content: AgUiSchema.ToolMessage["content"]) {
	return typeof content === "string" ? content : content.map((part) => (part.type === "text" ? part.text : "")).join("");
}

function reasonOf(text: string) {
	const error = Option.getOrUndefined(readJson(text));
	return Predicate.hasProperty(error, "message") && Predicate.isString(error.message) ? error.message : text;
}

// Words travel as they are, so a text that is no JSON stands for itself, and "4711" may be meant as words.
function read(schema: Schema.Top, text: string): { readonly fits: boolean; readonly value: unknown } {
	const json = Option.getOrElse(readJson(text), () => text);
	const decode = Schema.decodeUnknownOption(asJson(schema));
	const value = Option.orElse(decode(json), () => decode(text));
	return { fits: Option.isSome(value), value: Option.getOrElse(value, () => json) };
}

// `findRoutes` reads "Find routes" to somebody who writes no code.
function spoken(name: string) {
	const words = name
		.replaceAll(/(?<=[a-z\d])(?=[A-Z])/gu, " ")
		.replaceAll(/[_-]+/gu, " ")
		.toLowerCase();
	return words.charAt(0).toUpperCase() + words.slice(1);
}

export function callOf(tool: Tool.Any | undefined, { asked, id, name, step }: CallPart): Call {
	const title = tool === undefined ? undefined : Option.getOrUndefined(Context.getOption(tool.annotations, Tool.Title));
	const named = { id, name, title: title ?? spoken(name) };
	if (step._tag === "Writing") {
		return { ...named, state: "writing" };
	}
	const params = read(tool === undefined || Tool.isDynamic(tool) ? Schema.Unknown : tool.parametersSchema, asked === "" ? "{}" : asked);
	const call = { ...named, params: params.value };
	switch (step._tag) {
		case "Answered": {
			if (step.failed) {
				return { ...call, failure: reasonOf(textOf(step.content)), state: "failed" };
			}
			const result = read(tool?.successSchema ?? Schema.Unknown, textOf(step.content));
			return { ...call, fits: params.fits && result.fits, result: result.value, state: "done" };
		}
		case "Lost":
			return { ...call, failure: "This did not finish.", state: "failed" };
		case "Stopped":
			return { ...call, state: "stopped" };
		default:
			return { ...call, fits: params.fits, progress: step._tag === "Running" ? step.progress : undefined, state: "running" };
	}
}
