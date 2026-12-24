import { Predicate } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";

export function answerWords(status: number, body: string, accepted: string) {
	if (status === HttpStatus.fromLiteral("OK")) {
		return accepted;
	}
	const reply: unknown = body.startsWith("{") ? JSON.parse(body) : body;
	return Predicate.hasProperty(reply, "code") ? String(reply.code) : `HTTP ${status}`;
}
