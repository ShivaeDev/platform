import type { HttpStaticServer } from "effect/http";

export type AssetOptions = Omit<Parameters<typeof HttpStaticServer.layer>[0], "cacheControl">;
