import { Effect, Predicate } from "effect";
import { words } from "@shivaedev/test-story/server/answers.ts";
import { toJson } from "@shivaedev/test-story/server/render.ts";

// Each call to a verb becomes a line of the story, such as: alice opens "my notes".
export function told<T extends object>(who: string, verbs: T, tell: (line: string) => void): T {
	return new Proxy(verbs, {
		get(target, key) {
			const verb: unknown = Reflect.get(target, key);
			if (typeof verb !== "function") {
				return verb;
			}
			return (...input: readonly unknown[]): unknown => {
				const given = input.filter((each) => !Effect.isEffect(each)).map((each) => (Predicate.isBigInt(each) ? String(each) : toJson(each)));
				tell([who, words(String(key)), given.join(", ")].join(" ").trim());
				return Reflect.apply(verb, target, input);
			};
		},
	});
}
