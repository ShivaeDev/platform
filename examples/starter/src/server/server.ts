import { start } from "@shivaedev/server/adapters/start.ts";
import { webHost } from "@shivaedev/server/webHost.ts";
import { app } from "#server/app.ts";
import { web } from "#server/web.ts";

start(webHost(app, web));
