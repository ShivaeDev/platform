import type { OtlpSpan } from "@shivaedev/test-story/server/otlpReceiver.ts";

type Attribute = OtlpSpan["attributes"][number];

function contentOf(value: Attribute["value"]): unknown {
	const [content] = value.arrayValue === undefined ? Object.values(value) : [value.arrayValue.values?.map(contentOf)];
	return typeof content === "string" && content.startsWith("{") ? JSON.parse(content) : content;
}

export function spanAttributes(attributes: readonly Attribute[]): Record<string, unknown> {
	return Object.fromEntries(attributes.map(({ key, value }) => [key, contentOf(value)]));
}
