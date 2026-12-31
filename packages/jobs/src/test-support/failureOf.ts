import { Predicate, Redacted } from "effect";

// What an error says, with what our own errors keep hidden from a log.
export function failureOf(error: unknown): string {
	const said = Predicate.hasProperty(error, "message") ? String(error.message) : String(error);
	return Predicate.hasProperty(error, "original") && Redacted.isRedacted(error.original)
		? `${said}: ${failureOf(Redacted.value(error.original))}`
		: said;
}
