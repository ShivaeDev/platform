import { Cause, Context, type References } from "effect";
import { expect, it } from "vitest";
import { redactCause, redactDefect, redactDiagnosticCause } from "#redactCause.ts";

class Request extends Context.Service<Request, { readonly password: string }>()("@shivaedev/errors/test/Request") {}

function leakingError() {
	return Object.assign(new Error("connect with password=hunter2-plaintext failed"), {
		apiKey: "key-plaintext",
		detail: "Authorization: Bearer bearer-plaintext",
		status: 503,
	});
}

it("redactDefect masks an error's message, stack and fields and keeps its name and public fields", () => {
	const defect = redactDefect(leakingError());
	expect(defect).toBeInstanceOf(Error);
	expect(defect).toMatchObject({ apiKey: "<redacted>", detail: "Authorization: <redacted> <redacted>", status: 503 });
	expect(defect).toHaveProperty("message", "connect with password=<redacted> failed");
	expect(defect).toHaveProperty("name", "Error");
	expect(defect).toHaveProperty("stack", expect.stringContaining("password=<redacted>"));
});

const STACK = "private name: private message\n    at charge (/srv/charge.ts:1:1)";

it.each([
	["cause", "<redacted>", STACK],
	["message", "<redacted>", "private name: <redacted>\n    at charge (/srv/charge.ts:1:1)"],
	["name", "Error", "Error: private message\n    at charge (/srv/charge.ts:1:1)"],
	["stack", "<redacted>", "<redacted>"],
])("redactDefect masks an error's %s when the policy names it, also where the stack repeats it", (field, shown, stack) => {
	const error = Object.assign(new Error("private message", { cause: "private cause" }), { name: "private name" });
	error.stack = STACK;
	const defect = redactDefect(error, (key) => key === field);
	expect(defect).toHaveProperty(field, shown);
	expect(defect).toHaveProperty("stack", stack);
});

it("redactDefect masks an error whose message, name or stack is missing", () => {
	const unnamed = Object.assign(new Error("connect with password=hunter2-plaintext failed"), { name: undefined, stack: null });

	expect(redactDefect(new Cause.NoSuchElementError())).toMatchObject({ message: "", name: "NoSuchElementError" });
	expect(redactDefect(unnamed)).toMatchObject({ message: "connect with password=<redacted> failed", name: "Error", stack: undefined });
});

it("redactDefect masks a defect that is not an error", () => {
	expect(redactDefect({ tenant: "acme", token: "tok-plaintext" })).toStrictEqual({ tenant: "acme", token: "<redacted>" });
});

it("redactCause masks defects and leaves typed failures and interruptions as they are", () => {
	const failure = { password: "typed-plaintext" };
	const cause = redactCause(Cause.combine(Cause.combine(Cause.fail(failure), Cause.die(leakingError())), Cause.interrupt(7)));
	const [fail, die, interrupt] = cause.reasons;
	expect(fail).toMatchObject({ _tag: "Fail", error: failure });
	expect(die).toMatchObject({ _tag: "Die", defect: { apiKey: "<redacted>", detail: "Authorization: <redacted> <redacted>" } });
	expect(interrupt).toMatchObject({ _tag: "Interrupt", fiberId: 7 });
});

it("redactCause keeps the annotations of each defect", () => {
	const annotated = Cause.annotate(Cause.die(leakingError()), Context.make(Request, { password: "annotation-plaintext" }));
	const annotations = redactCause(annotated).reasons.map((reason) => Context.getOrUndefined(Cause.reasonAnnotations(reason), Request));
	expect(annotations).toStrictEqual([{ password: "annotation-plaintext" }]);
});

it("redactDiagnosticCause masks failures, defects and annotations and keeps interruptions", () => {
	const annotated = Cause.annotate(
		Cause.combine(Cause.combine(Cause.fail({ password: "typed-plaintext" }), Cause.die(leakingError())), Cause.interrupt(7)),
		Context.make(Request, { password: "annotation-plaintext" }),
	);
	const cause = redactDiagnosticCause(annotated);
	const [fail, die, interrupt] = cause.reasons;
	expect(fail).toMatchObject({ _tag: "Fail", error: { password: "<redacted>" } });
	expect(die).toMatchObject({ _tag: "Die", defect: { apiKey: "<redacted>", detail: "Authorization: <redacted> <redacted>" } });
	expect(interrupt).toMatchObject({ _tag: "Interrupt", fiberId: 7 });
	const annotations = cause.reasons.map((reason) => Context.getOrUndefined(Cause.reasonAnnotations(reason), Request));
	expect(annotations).toStrictEqual([{ password: "<redacted>" }, { password: "<redacted>" }, { password: "<redacted>" }]);
});

function framed(names: readonly string[]): Cause.Cause<never> {
	const frame = names.reduceRight<References.StackFrame | undefined>(
		(parent, name) => ({ name, parent, stack: () => `Error\n    at ${name} (/srv/charge.ts:1:1)` }),
		undefined,
	);
	return frame === undefined ? Cause.die("declined") : Cause.annotate(Cause.die("declined"), Context.make(Cause.StackTrace, frame));
}
function frames(cause: Cause.Cause<unknown>) {
	const found: string[] = [];
	for (const reason of cause.reasons) {
		let frame = Context.getOrUndefined(Cause.reasonAnnotations(reason), Cause.StackTrace);
		while (frame !== undefined) {
			found.push(frame.name, frame.stack() ?? "no stack");
			frame = frame.parent;
		}
	}
	return found;
}

it("redactDiagnosticCause keeps Effect's own stack frames with the credentials in them masked, and drops them when stacks are sensitive", () => {
	const cause = framed(["charge token=tok-plaintext", "checkout"]);
	expect(frames(redactDiagnosticCause(cause))).toStrictEqual([
		"charge token=<redacted>",
		"Error\n    at charge token=<redacted> (/srv/charge.ts:1:1)",
		"checkout",
		"Error\n    at checkout (/srv/charge.ts:1:1)",
	]);
	expect(frames(redactDiagnosticCause(cause, (key) => key === "stack"))).toStrictEqual([]);
});

it("redactDiagnosticCause cuts a long chain of stack frames to one a reader can still walk to its end", () => {
	const cause = framed(Array.from({ length: 40 }, (_, index) => `step ${index}`));
	const kept = frames(redactDiagnosticCause(cause));
	expect(kept.length).toBeLessThan(frames(cause).length);
	expect(kept).toContain("step 1");
});
