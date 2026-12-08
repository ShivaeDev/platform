import type { ServerCodeOptions } from "#serverCode.ts";

// @ts-expect-error A package the browser must not reach is imported only from a server/ folder.
void ({ oldFormFolders: [], root: ".", serverOnly: ["pg-boss"] } satisfies ServerCodeOptions);
