// A hand-built OTLP JSON export, because the Effect tracer never emits array, key-value list or bytes values.
export const hiddenBytes = Buffer.from("hidden-bytes").toString("base64");
function text(key: string, value: string) {
	return { key, value: { stringValue: value } };
}
const ids = { spanId: "0000000000000001", traceId: "00000000000000000000000000000001" };
const deployment = { key: "deployment", value: { kvlistValue: { values: [text("api_key", "hidden-resource-key")] } } };
const urls = { key: "app.urls", value: { arrayValue: { values: [{ stringValue: "https://app.example/?token=hidden-array-token" }] } } };
const nestedSpan = {
	...ids,
	attributes: [
		urls,
		{ key: "app.blob", value: { bytesValue: hiddenBytes } },
		text("app.kept", "kept-nested-note"),
		text("url.full", "https://app.example/orders/hidden-12345/items"),
		{ key: "url.full", value: { arrayValue: { values: [{ stringValue: "https://app.example/orders/hidden-12345/items" }] } } },
		text("url.path", "/orders/hidden-12345/items"),
		text("http.url", "https://app.example/orders/hidden-12345/items"),
	],
	endTimeUnixNano: "2",
	events: [
		{
			attributes: [text("secret", "hidden-event-secret"), text("exception.message", 'Cannot save "hidden-quoted-order"')],
			name: "kept-event?code=hidden-event-code",
			timeUnixNano: "1",
		},
	],
	links: [{ ...ids, attributes: [text("password", "hidden-link-password")], spanId: "0000000000000002" }],
	name: "nested render https://app.example/?code=hidden-name-code",
	startTimeUnixNano: "1",
	status: { code: 2, message: 'failed with "hidden-status-detail"' },
};
export const browserTraceExport = JSON.stringify({
	resourceSpans: [{ resource: { attributes: [deployment] }, scopeSpans: [{ spans: [nestedSpan] }] }],
});

const PAGE_TRACE_ID = "4bf92f3577b34da6a3ce929d0e0e4736";
function pageSpan(spanId: string, parentSpanId?: string) {
	return {
		endTimeUnixNano: "1700000000100000000",
		kind: 3,
		name: "page click",
		...(parentSpanId === undefined ? {} : { parentSpanId }),
		spanId,
		startTimeUnixNano: "1700000000000000000",
		traceId: PAGE_TRACE_ID,
	};
}
function pageExport(...spans: readonly Record<string, unknown>[]) {
	return JSON.stringify({ resourceSpans: [{ scopeSpans: [{ spans }] }] });
}
export const pageTraceIds = {
	export: JSON.stringify({
		resourceSpans: [
			{
				resource: { attributes: [{ key: "service.name", value: { stringValue: "browser" } }] },
				scopeSpans: [{ spans: [pageSpan("00f067aa0ba902b7"), pageSpan("00f067aa0ba902b9", "00f067aa0ba902b7")] }],
			},
		],
	}),
	traceId: PAGE_TRACE_ID,
};
export const malformedNumberExport = pageExport({ ...pageSpan("00f067aa0ba902b7"), startTimeUnixNano: "not-a-number" });
function pageExportWith(fields: Record<string, unknown>) {
	return pageExport({ ...pageSpan("00f067aa0ba902b7"), ...fields });
}
export const unwritablePageExports = [
	["a start time of 2^64", pageExportWith({ startTimeUnixNano: "18446744073709551616" })],
	["an end time padded past 20 digits", pageExportWith({ endTimeUnixNano: "000000000000000000001" })],
	["an integer attribute of 2^63", pageExportWith({ attributes: [{ key: "page.clicks", value: { intValue: "9223372036854775808" } }] })],
	["an integer attribute of -2^63 - 1", pageExportWith({ attributes: [{ key: "page.clicks", value: { intValue: "-9223372036854775809" } }] })],
	[
		"an integer attribute padded past 20 characters",
		pageExportWith({ attributes: [{ key: "page.clicks", value: { intValue: "-09223372036854775808" } }] }),
	],
	["2^32 dropped attributes", pageExportWith({ droppedAttributesCount: 4_294_967_296 })],
	["a trace id that is not hex", pageExportWith({ traceId: "not-hex-at-all!!not-hex-at-all!!" })],
	["a trace id of 4 hex digits", pageExportWith({ traceId: "1234" })],
	["a trace id of 31 hex digits", pageExportWith({ traceId: "4bf92f3577b34da6a3ce929d0e0e473" })],
	["an empty trace id", pageExportWith({ traceId: "" })],
	["a span id that is not hex", pageExportWith({ spanId: "zzzzzzzzzzzzzzzz" })],
	["a parent span id of 4 characters", pageExportWith({ parentSpanId: "zzzz" })],
	["a link to a span id that is not hex", pageExportWith({ links: [{ spanId: "zzzzzzzzzzzzzzzz", traceId: PAGE_TRACE_ID }] })],
	["a link to a trace id of 4 hex digits", pageExportWith({ links: [{ spanId: "00f067aa0ba902b7", traceId: "1234" }] })],
	["span kind -1", pageExportWith({ kind: -1 })],
	["span kind 999", pageExportWith({ kind: 999 })],
	["status code 3", pageExportWith({ status: { code: 3 } })],
] as const;
export const edgePageExport = pageExport({
	...pageSpan("00F067AA0BA902B7", ""),
	attributes: [{ key: "page.clicks", value: { intValue: "-9223372036854775808" } }],
	droppedAttributesCount: 4_294_967_295,
	endTimeUnixNano: "18446744073709551615",
	kind: 5,
	links: [{ spanId: "00F067AA0BA902B9", traceId: "4BF92F3577B34DA6A3CE929D0E0E4736" }],
	startTimeUnixNano: "18446744073709551615",
	traceId: "4BF92F3577B34DA6A3CE929D0E0E4736",
});
