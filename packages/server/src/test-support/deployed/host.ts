import { app } from "#test/shipped-app/app.ts";
import { web } from "#test/shipped-app/web.ts";
import { webHost } from "#webHost.ts";

export const deployedHost = webHost(app, web);
