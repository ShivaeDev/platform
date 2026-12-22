import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { migrateApp } from "@shivaedev/server/migrateApp.ts";
import { app } from "#server/app.ts";

NodeRuntime.runMain(migrateApp(app));
