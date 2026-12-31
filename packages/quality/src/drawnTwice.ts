import type { TestUserConfig } from "vitest/config";

function fileOf(name: string) {
	return `src/${name}.dom.spec.ts`;
}

// The named stories run in the "dom" project with React's screens and once more with Effect UI's, which `inject("drawnBy")` tells apart.
export function drawnTwice(test: TestUserConfig, stories: readonly string[], onlyWithEffect: readonly string[] = []): TestUserConfig {
	return {
		...test,
		project: [...(Array.isArray(test.project) ? test.project : []), "dom-effect-ui"],
		projects: (test.projects ?? []).flatMap((project) => {
			if (!(typeof project === "object" && "test" in project && project.test?.name === "dom")) {
				return [project];
			}
			const alone = onlyWithEffect.map(fileOf);
			const include = [...stories.map(fileOf), ...alone];
			const exclude = [...(project.test.exclude ?? []), ...alone.map((file) => `**/${file}`)];
			return [
				{ ...project, test: { ...project.test, exclude, provide: { drawnBy: "react" } } },
				{ ...project, test: { ...project.test, include, name: "dom-effect-ui", provide: { drawnBy: "effect-ui" } } },
			];
		}),
	};
}
