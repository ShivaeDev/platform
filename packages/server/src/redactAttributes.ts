import type { OtlpResource } from "effect/observability";
import { maskedAddress } from "@shivaedev/errors/maskedPath.ts";
import { REDACTED, redactText, type SensitiveKey } from "@shivaedev/errors/sensitive.ts";

interface AttributeValue {
	readonly arrayValue?: { readonly values: readonly AttributeValue[] };
	readonly boolValue?: boolean | null;
	readonly bytesValue?: unknown;
	readonly doubleValue?: number | null;
	readonly intValue?: string | number | null;
	readonly kvlistValue?: { readonly values: readonly Attribute[] };
	readonly stringValue?: string | null;
}
interface Attribute {
	readonly key: string;
	readonly value: AttributeValue;
}
interface Redaction {
	readonly mask?: ((text: string, sensitive: SensitiveKey, key: string) => string) | undefined;
	readonly sensitive: SensitiveKey;
}

export const ADDRESS_KEYS = new Set(["http.target", "http.url", "url.full", "url.path"]);

function plainText(text: string, sensitive: SensitiveKey, key: string) {
	return redactText(text, sensitive, undefined, key);
}

function redactValue(value: AttributeValue, key: string, redaction: Redaction): Omit<OtlpResource.AnyValue, "bytesValue"> {
	const { arrayValue, bytesValue, kvlistValue, stringValue, ...plain } = value;
	const { mask = plainText, sensitive } = redaction;
	if (typeof stringValue === "string") {
		return { stringValue: mask(ADDRESS_KEYS.has(key) ? maskedAddress(stringValue) : stringValue, sensitive, key) };
	}
	if (arrayValue !== undefined) {
		return { arrayValue: { values: arrayValue.values.map((item) => redactValue(item, key, redaction)) } };
	}
	if (kvlistValue !== undefined) {
		return { kvlistValue: { values: redactAttributes(kvlistValue.values, redaction) } };
	}
	// Bytes are opaque, so they cannot be checked for secrets.
	return bytesValue === undefined ? plain : { stringValue: REDACTED };
}

export function redactAttributes(attributes: readonly Attribute[], redaction: Redaction) {
	return attributes.map(({ key, value }) => ({
		key,
		value: redaction.sensitive(key) ? { stringValue: REDACTED } : redactValue(value, key, redaction),
	}));
}
