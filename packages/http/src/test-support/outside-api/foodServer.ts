import { Effect } from "effect";
import { type FakeHttpReply, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";

const FOODS: Readonly<Record<string, unknown>> = {
	"/foods/apples": { energy: 52, name: "apples" },
	"/foods/oats": { energy: 379, name: "oats" },
	"/foods/search": { energy: 379, name: "oats" },
};

export const foodServer = Effect.gen(function* () {
	const scripted = new Map<string, FakeHttpReply>();
	function reply({ params }: { readonly params: Readonly<Record<string, string>> }): FakeHttpReply {
		const path = `/${params.path}`;
		const food = FOODS[path];
		return scripted.get(path) ?? (food === undefined ? { body: { error: "unknown" }, status: 404 } : { body: food });
	}
	const service = yield* fakeHttpService({
		routes: { asks: { path: "/:path*", reply }, changes: { method: "POST", path: "/:path*", reply } },
	});
	return { scripted, service };
});
