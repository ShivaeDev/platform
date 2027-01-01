import { Cause } from "effect";
import { type Callers, traceOf } from "#test/app/callers.ts";

function reasonOf(error: unknown) {
	if (error instanceof Error) {
		return error.message;
	}
	return typeof error === "string" ? error : JSON.stringify(error);
}

function reasonsIn(parts: readonly unknown[]) {
	return parts.filter(Cause.isCause).map(Cause.pretty);
}

// What the operator reads in the logs and traces of the running app.
export function logVerbs({ account, host, named }: Callers) {
	const { logs, receiver } = host;
	type Span = (typeof receiver.spans)[number];
	function outputs() {
		return Object.entries({
			logs: JSON.stringify(logs.map(({ annotations, cause, message }) => ({ annotations, message, reasons: reasonsIn([cause, message].flat()) }))),
			spans: JSON.stringify(receiver.spans),
		});
	}
	function messagesAt(level: "Error" | "Warn") {
		return logs.filter((log) => log.level === level).map(({ message }) => String([message].flat()[0]));
	}
	function valueIn({ attributes }: Span, name: string) {
		return attributes.find(({ key }) => key === name)?.value.stringValue;
	}
	return {
		addressSources: () =>
			receiver.spans.flatMap(({ attributes }) =>
				attributes.filter(({ key }) => key.startsWith("auth.rate_limit")).map(({ key, value }) => `${key}: ${value.stringValue}`),
			),
		credentialLeaks: (name: string) => {
			const { credential } = account(name);
			const secrets = { credential, "encoded credential": encodeURIComponent(credential), token: credential.split(".")[0] ?? "" };
			return outputs().flatMap(([output, text]) =>
				Object.entries(secrets)
					.filter(([, secret]) => text.includes(secret))
					.map(([secret]) => `${secret} in ${output}`),
			);
		},
		diagnosticMentions: (text: string) =>
			outputs()
				.filter(([, output]) => output.includes(text))
				.map(([output]) => output),
		errors: () => messagesAt("Error"),
		failedRequests: () => receiver.spans.filter(({ kind, status }) => kind === 2 && status?.code === 2).map(({ status }) => status?.message),
		handled: () =>
			logs
				.filter(({ message }) => message === "handled")
				.map(({ annotations }) => `${annotations.requestId}: ${named(String(annotations.userId))}`)
				.toSorted(),
		hostStops: () => host.stop,
		// Each line that carries the message, with what failed, the request it belongs to and whether it stands in that request's trace.
		logged: (line: string) =>
			logs
				.filter(({ message }) => [message].flat()[0] === line)
				.map(({ annotations, message, traceId }) => {
					const failure = Array.isArray(message) ? message[1] : undefined;
					return {
						...(failure === undefined ? {} : { failure: { cause: failure.cause?.message, cookie: failure.cookie, message: failure.message } }),
						method: annotations["rpc.method"],
						requestId: annotations.requestId,
						traced: traceId === traceOf(String(annotations.requestId)),
						user: annotations.name ?? named(String(annotations.userId)),
					};
				}),
		loggedReasons: () => [...new Set(logs.filter(({ cause }) => cause.reasons.length > 0).map(({ cause }) => reasonOf(Cause.squash(cause))))],
		reportedErrors: () =>
			logs
				.filter(({ annotations }) => annotations["browser.kind"] !== undefined)
				.map(({ annotations }) => (annotations["user.id"] === undefined ? "nobody" : named(String(annotations["user.id"])))),
		tracedCallers: () =>
			receiver.spans
				.filter((span) => ["desk.read", "members.profile"].includes(span.name) && valueIn(span, "user.id") !== undefined)
				.map((span) => `${valueIn(span, "request.id")}: ${named(valueIn(span, "user.id") ?? "")}`)
				.toSorted(),
		warnings: () => messagesAt("Warn"),
	};
}
