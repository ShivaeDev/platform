// A host refusal answers an RFC 9457 problem, which a story reads by its detail; any other body is read as it is.
export function refusalWords(body: string) {
	if (!body.startsWith("{")) {
		return body;
	}
	const problem: { readonly detail?: unknown; readonly type?: unknown } = JSON.parse(body);
	return problem.type === "about:blank" && typeof problem.detail === "string" ? `${problem.detail} (problem)` : body;
}
