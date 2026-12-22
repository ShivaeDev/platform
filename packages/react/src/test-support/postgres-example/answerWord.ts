export function answerWord(result: { readonly _tag: "Success" | "Failure"; readonly failure?: unknown }) {
	if (result._tag === "Success") {
		return "saved";
	}
	const failure = result.failure;
	return `rejected as ${typeof failure === "object" && failure !== null && "_tag" in failure ? String(failure._tag) : String(failure)}`;
}
