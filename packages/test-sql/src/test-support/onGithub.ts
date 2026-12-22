import { environmentVariable } from "#server/adapters/environmentVariable.ts";

// The settings hold for the whole server, and a developer's server also holds databases that must survive a power cut.
export const onGithub = {
	configured: environmentVariable("GITHUB_ACTIONS") !== undefined,
	requirement: "run it in a GitHub Actions job, whose server is thrown away",
};
