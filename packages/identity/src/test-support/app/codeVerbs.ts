import { Effect, Redacted, Schema } from "effect";
import { ASK_CODE_PATH, CodeTicket, MORE_CODES_PATH, USE_CODE_PATH } from "#mailedCode.ts";
import { answerWords } from "#test/app/answerWords.ts";
import { type Callers, stored } from "#test/app/callers.ts";
import { authRequest } from "#test/app/clients.ts";
import { emailOf } from "#test/app/people.ts";

// Each stands in another network, and remembers the ticket of what it asked.
const NETWORKS = {
	"her laptop": "203.0.113.10",
	"her office": "203.0.113.20",
	"her phone": "203.0.113.30",
	"her train": "203.0.113.40",
	"the stranger's": "198.51.100.1",
	"the stranger's website": "198.51.100.2",
};
type Browser = keyof typeof NETWORKS;

interface Use {
	// Whom the story calls with the new session. Without it that is the address, and its session from before is forgotten.
	readonly as?: string;
	readonly calls?: string;
	readonly code?: string;
	readonly from?: Browser;
}

const Entered = Schema.fromJsonString(
	Schema.Struct({ session: Schema.Struct({ id: Schema.String }), user: Schema.Struct({ id: Schema.String, name: Schema.String }) }),
);

const readTicket = Schema.decodeUnknownSync(Schema.fromJsonString(CodeTicket));

export function codeVerbs({ host, named, state }: Callers) {
	const tickets = new Map<Browser, string>();
	const wasHere = new Map<Browser, { readonly cookie: string }>();
	function posts(from: Browser, path: string, body: object) {
		const origin = from === "the stranger's website" ? "https://attacker.example" : host.baseUrl;
		return authRequest(host, path.slice(1), { ...wasHere.get(from), origin, "x-real-ip": NETWORKS[from] }, body);
	}
	function codes(name: string) {
		return state.mail.codes.filter(({ user }) => user.email === emailOf(name)).map(({ code }) => Redacted.value(code));
	}
	function moreCodes(name: string) {
		return state.mail.moreCodes.filter(({ user }) => user.email === emailOf(name)).map(({ url }) => Redacted.value(url));
	}
	function newest(name: string) {
		return codes(name).at(-1) ?? "000000";
	}
	function keepCookie(from: Browser, headers: Headers) {
		const kept = headers.get("set-cookie")?.match(/[^ ,;]+code_was_here=[^;]+/u)?.[0];
		if (kept !== undefined) {
			wasHere.set(from, { cookie: kept });
		}
	}
	return {
		asksForCode: Effect.fnUntraced(function* (name: string, from: Browser = "her laptop") {
			const { body, status } = yield* posts(from, ASK_CODE_PATH, { email: emailOf(name) });
			if (status === 200) {
				tickets.set(from, readTicket(body).ticket);
			}
			return answerWords(status, body, "accepted");
		}),
		codeOf: newest,
		codesInDatabase: () => stored(({ verifications }) => verifications),
		codesSentTo: (name: string) => codes(name).length,
		linksForMoreCodes: (name: string) => moreCodes(name).length,
		opensLinkForMoreCodes: Effect.fnUntraced(function* (name: string, from: Browser) {
			const link = new URL(moreCodes(name).at(-1) ?? MORE_CODES_PATH, host.baseUrl);
			const { headers, status } = yield* authRequest(host, `${MORE_CODES_PATH.slice(1)}${link.search}`, { "x-real-ip": NETWORKS[from] });
			keepCookie(from, headers);
			return { session: headers.get("set-cookie")?.includes("session_token") ?? false, status, to: headers.get("location") };
		}),
		usesCode: Effect.fnUntraced(function* (name: string, { as = name, calls, code = newest(name), from = "her laptop" }: Use = {}) {
			const given = { code, email: emailOf(name), ticket: tickets.get(from) ?? "none", ...(calls !== undefined && { name: calls }) };
			const { body, headers, status } = yield* posts(from, USE_CODE_PATH, given);
			const cookie = headers.get("set-cookie")?.split(";")[0];
			if (cookie === undefined || status !== 200) {
				return answerWords(status, body, "no session");
			}
			keepCookie(from, headers);
			const { session, user } = Schema.decodeUnknownSync(Entered)((yield* authRequest(host, "get-session", { cookie })).body);
			const owner = named(user.id);
			state.accounts.set(as, { cookie, credential: "", session: session.id, user });
			return owner === user.id ? `a new account for ${user.name}` : `${owner}'s account`;
		}),
		wrongCode: (name: string) => (newest(name) === "111111" ? "222222" : "111111"),
	};
}
