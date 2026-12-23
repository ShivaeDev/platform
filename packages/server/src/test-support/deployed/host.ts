import { app } from "#test/shipped/app.ts";
import { web } from "#test/shipped/web.ts";
import { webHost } from "#webHost.ts";

export const deployedHost = webHost(app, web);
