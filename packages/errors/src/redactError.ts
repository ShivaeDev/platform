import { Predicate } from "effect";
import { REDACTED, redactText, type SensitiveKey } from "#sensitive.ts";

// A data field called `name` sits on the error itself, as every field of a tagged error does. The error's own name is then the one of its class.
export function redactErrorName(error: Error, sensitive: SensitiveKey): string {
	const holdsData = sensitive("name") && Object.prototype.propertyIsEnumerable.call(error, "name");
	const name: unknown = holdsData ? error.constructor.name : error.name;
	return redactText(Predicate.isString(name) ? name : "Error", sensitive);
}
export function redactErrorMessage(error: Error, sensitive: SensitiveKey): string {
	return sensitive("message") ? REDACTED : redactText(Predicate.isString(error.message) ? error.message : "", sensitive);
}
export function hidesStackHeader(sensitive: SensitiveKey): boolean {
	return sensitive("name") || sensitive("message");
}
const STACK_FRAME = /^\s*at .*(?::\d+|<anonymous>|native|index \d+)\)?$/u;
export function redactStackFrames(stack: string, header: string, sensitive: SensitiveKey): string {
	const frames = stack.split("\n").filter((line) => STACK_FRAME.test(line));
	return frames.length === 0 ? header : `${header}\n${redactText(frames.join("\n"), sensitive)}`;
}
// A stack starts with the error's name and message. When either is sensitive, only its frames are kept, below a header that is masked already.
export function redactErrorStack(error: Error, sensitive: SensitiveKey): string | undefined {
	if (!Predicate.isString(error.stack)) {
		return undefined;
	}
	if (sensitive("stack")) {
		return REDACTED;
	}
	if (hidesStackHeader(sensitive)) {
		const [beforeMessage = "", ...afterMessage] = error.stack.split(error.message);
		const frames = afterMessage.length === 0 ? beforeMessage : afterMessage.join(error.message);
		return redactStackFrames(frames, `${redactErrorName(error, sensitive)}: ${redactErrorMessage(error, sensitive)}`, sensitive);
	}
	return redactText(error.stack, sensitive);
}
