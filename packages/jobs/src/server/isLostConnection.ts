import { Predicate } from "effect";

const ENDED_BY_SERVER = /^(?:08|57P0[1-3])/u;
const ENDED_ON_THE_WAY = /^(?:ECONNREFUSED|ECONNRESET|ENOTCONN|EPIPE|ETIMEDOUT)$/u;

// pg-boss connects again by itself after these, so a restart of the database is no error of the app. The driver gives a socket that closed under a query no code.
export function isLostConnection(error: Error) {
	const code = Predicate.hasProperty(error, "code") ? String(error.code) : "";
	return ENDED_BY_SERVER.test(code) || ENDED_ON_THE_WAY.test(code) || error.message.startsWith("Connection terminated");
}
