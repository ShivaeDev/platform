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
// Measured: the files of #3295.
// Measured: the files of #3295.
