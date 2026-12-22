import { repositoryHas } from "#test/ruleStory.ts";

export function scriptBesideGreeting(script: string) {
	return repositoryHas(
		{
			content: JSON.stringify({ dependencies: { "@effect/platform-node": "*", "@shivaedev/script": "*" }, name: "app", type: "module" }),
			path: "package.json",
		},
		{ content: `${script}\n`, path: "script/greet.ts" },
		{ content: "export const greeting = 1;\n", path: "script/greeting.ts" },
	);
}
