import type { OtlpSpan } from "@shivaedev/test-story/server/otlpReceiver.ts";

type Attribute = OtlpSpan["attributes"][number];

function contentOf(value: Attribute["value"]): unknown {
	return value.arrayValue === undefined ? Object.values(value)[0] : value.arrayValue.values?.map(contentOf);
}

export function spanAttributes(attributes: readonly Attribute[]): Record<string, unknown> {
	return Object.fromEntries(attributes.map(({ key, value }) => [key, contentOf(value)]));
}
