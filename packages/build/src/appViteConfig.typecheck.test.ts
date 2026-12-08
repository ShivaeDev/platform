import { appViteConfig } from "#appViteConfig.ts";

// @ts-expect-error The bundle check always runs; old-form folders are listed in oldFormFolders.
void appViteConfig([], [], [], { bundleCheck: false });

// @ts-expect-error The dev proxy reaches the application host at the port in PORT, the same setting the host listens on.
void appViteConfig([], [], [], { apiPort: 3100 });

// @ts-expect-error A package the browser must not reach is imported only from a server/ folder.
void appViteConfig([], [], [], { serverOnly: ["pg-boss"] });
