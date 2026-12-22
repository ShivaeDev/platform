import { start } from "@shivaedev/server/adapters/start.ts";
import { workerHost } from "@shivaedev/server/workerHost.ts";
import { app } from "#server/app.ts";

start(workerHost(app));
