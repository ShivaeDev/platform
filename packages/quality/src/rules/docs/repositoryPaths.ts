import { repositoryPathFindings } from "#repositoryPathFindings.ts";
import { defineRule } from "#rule.ts";

export const repositoryPaths = defineRule({
	check: repositoryPathFindings,
	description:
		"Repository paths in Markdown backticks exist. Check explicit relative paths and paths beneath known repository folders; leave examples, globs, commands and URLs alone. Write a path that is only an example with a placeholder, such as <app>/src/main.ts.",
	id: "docs/repository-paths",
});
