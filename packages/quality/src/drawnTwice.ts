import type { TestUserConfig } from "vitest/config";

// The named stories run in the "dom" project with React's screens and once more with Effect UI's, which `inject("drawnBy")` tells apart.
export function drawnTwice(test: TestUserConfig, stories: readonly string[]): TestUserConfig {
	return {
		...test,
		project: [...(Array.isArray(test.project) ? test.project : []), "dom-effect-ui"],
		projects: (test.projects ?? []).flatMap((project) => {
			if (!(typeof project === "object" && "test" in project && project.test?.name === "dom")) {
				return [project];
			}
			const include = stories.map((name) => `src/${name}.dom.spec.ts`);
			return [
				{ ...project, test: { ...project.test, provide: { drawnBy: "react" } } },
				{ ...project, test: { ...project.test, include, name: "dom-effect-ui", provide: { drawnBy: "effect-ui" } } },
			];
		}),
	};
}
