import { app } from "#test/deployed/app.ts";
import { web } from "#test/deployed/web.ts";
import { webHost } from "#webHost.ts";

export const deployedHost = webHost(app, web);
