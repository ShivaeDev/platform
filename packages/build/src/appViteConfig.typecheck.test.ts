import { appViteConfig } from "#appViteConfig.ts";

// @ts-expect-error The bundle check always runs; old-form folders are listed in oldFormFolders.
void appViteConfig([], [], [], { bundleCheck: false });
