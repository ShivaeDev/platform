import { Option, Schema } from "effect";
import { maskPostgresValues } from "#maskPostgresValues.ts";
import { privateKeyBlocks } from "#privateKeyBlocks.ts";
import { sensitiveAssignmentValues } from "#sensitiveAssignmentValues.ts";

export const REDACTED = "<redacted>";
const MAX_STRING = 2048;
const SENSITIVE_PARTS = [
	"password",
	"passphrase",
	"secret",
	"token",
	"authorization",
	"cookie",
	"apikey",
	"accesskey",
	"credential",
	"privatekey",
	"jwt",
	"bearer",
	"signature",
	"sessionid",
	"cardnumber",
	"accountnumber",
	"csrf",
	"xsrf",
];
const SENSITIVE_WORDS = new Set(["otp", "pin", "cvv", "cvc", "ssn", "iban"]);
const SENSITIVE_NAMES = new Set(["session", "pan", "sig", "db.user", "db.user.name", "db.connectionstring"]);
export interface SensitiveKey {
	readonly maskText?: ((text: string) => string) | undefined;
	(key: string): boolean;
}
export function withTextMask(sensitive: SensitiveKey, maskText: (text: string) => string): SensitiveKey {
	return Object.assign((key: string) => sensitive(key), { maskText });
}
function wordsOf(key: string): string[] {
	return key
		.replaceAll(/(?<lower>[a-z0-9])(?<upper>[A-Z])/gu, "$<lower> $<upper>")
		.replaceAll(/(?<initial>[A-Z])(?<word>[A-Z][a-z])/gu, "$<initial> $<word>")
		.toLowerCase()
		.split(/[\s_-]+/u);
}
export function isSensitiveKey(key: string): boolean {
	const normalized = key.toLowerCase().replaceAll(/[-_]/gu, "");
	return (
		SENSITIVE_NAMES.has(normalized)
		|| SENSITIVE_PARTS.some((part) => normalized.includes(part))
		|| wordsOf(key).some((word) => SENSITIVE_WORDS.has(word))
	);
}
const AUTH_SCHEME = /(?<lead>\b(?:Bearer|Basic)\s+(?:[\w-]*(?:token|password|secret|credentials?|key)["'\s:=]+)?)[A-Za-z0-9%._~+/-]+=*/giu;
const JWT = /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*/gu;
const PREFIXED_TOKEN =
	/gh[oprsu]_[A-Za-z0-9]{36,}|github_pat_\w{22,}|[rs]k_(?:live|test)_[A-Za-z0-9]{24,}|A[KS]IA[0-9A-Z]{16}|xox[abps]-[A-Za-z0-9-]{10,}/gu;
const AUTHORIZATION_HEADER = /(?<lead>\bauthorization:[ \t]*[A-Za-z][\w-]*[ \t]+)[^\s"',;]+/giu;
type Range = readonly [start: number, end: number];
function rangesOf(text: string, pattern: RegExp): Range[] {
	return Array.from(text.matchAll(pattern), ({ groups, index, 0: found }) => [index + (groups?.lead ?? "").length, index + found.length]);
}
function mask(text: string, ranges: readonly Range[]): string {
	let result = "";
	let cursor = 0;
	for (const [start, end] of [...ranges].sort(([left], [right]) => left - right)) {
		if (start >= cursor) {
			result += `${text.slice(cursor, start)}${REDACTED}`;
		}
		cursor = Math.max(cursor, end);
	}
	return result + text.slice(cursor);
}
// Every rule reads the text as it was, because one that sees what another has hidden can miss the name a secret stands behind.
function scrub(text: string, sensitive: SensitiveKey): string {
	return mask(text, [
		...privateKeyBlocks(text),
		...[AUTH_SCHEME, AUTHORIZATION_HEADER, JWT, PREFIXED_TOKEN].flatMap((pattern) => rangesOf(text, pattern)),
		...sensitiveAssignmentValues(text, sensitive),
	]);
}
function redactQuotedValues(text: string): string {
	return text
		.replaceAll(
			/(?<expected>\bExpected(?:(?!\bExpected\b)[^\r\n])*?, (?:got|actual)[ \t]+)(?:"(?:\\[\s\S]|[^"\\])*"|[^\r\n]*)/gu,
			`$<expected>${REDACTED}`,
		)
		.replaceAll(/\bgot[ \t]+"(?:\\[\s\S]|[^"\\])*"/gu, `got ${REDACTED}`);
}
export function redactText(text: string, sensitive: SensitiveKey, maxLength = MAX_STRING, key = ""): string {
	const masked = sensitive.maskText?.(text) ?? text;
	const scrubbed = scrub(redactUrl(maskPostgresValues(redactQuotedValues(masked), REDACTED), key), sensitive);
	return scrubbed.length > maxLength ? `${scrubbed.slice(0, maxLength)}…<${scrubbed.length - maxLength} more chars>` : scrubbed;
}

function maskAddress(address: string): string {
	return address.replace(/#.+/su, `#${REDACTED}`).replaceAll(/(?<name>[?&][^?=&#]*)=[^&#]*/gu, `$<name>=${REDACTED}`);
}

const structuredUrl = Schema.decodeUnknownOption(
	Schema.fromJsonString(Schema.Unknown, {
		reviver: (key: string, item: unknown) => (typeof item === "string" ? redactUrl(item, key) : item),
	}),
);
function structured(value: string): string | undefined {
	return Option.getOrUndefined(Option.map(structuredUrl(value), (parsed) => JSON.stringify(parsed)));
}

export function redactUrl(value: string, key = ""): string {
	if (/(?:^|[._-])(?:fragment|userinfo|username|password)$/iu.test(key)) {
		return REDACTED;
	}
	if (/(?:^|[._-])query$/iu.test(key)) {
		return maskAddress(`?${value}`).slice(1);
	}
	if (/^\s*[[{]/u.test(value)) {
		const redacted = structured(value);
		if (redacted !== undefined) {
			return redacted;
		}
	}
	// A sentence has its own `?` and `#`, so they only count inside an address, which ends where the word does, or before `name=`.
	return value.replaceAll(/\/\/[^\s"/?#]*@/gu, `//${REDACTED}@`).replaceAll(/(?:\B\/|\?[\w.~%[\]-]+=)[^\s"`\\]*/gu, maskAddress);
}
