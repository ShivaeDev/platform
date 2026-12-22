import { Cache, Exit } from "effect";
import { viewerRepositoryAccess } from "#viewerRepositoryAccess.ts";

export const initializeGitHubApp = Cache.makeWith(viewerRepositoryAccess, {
	capacity: 100,
	timeToLive: (exit) => (Exit.isSuccess(exit) ? "60 seconds" : 0),
});
