import { Headers } from "effect/http";

const HEADER = "x-platform-subject";

export function subjectHeader(headers: Headers.Headers): string | undefined {
	return headers[HEADER];
}

export function withSubject(headers: Headers.Input | undefined, subject: string | undefined): Headers.Input | undefined {
	return subject === undefined ? headers : Headers.set(Headers.fromInput(headers), HEADER, subject);
}
