import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { migrateApp } from "#migrateApp.ts";
import { description } from "#test/deployed/description.ts";

NodeRuntime.runMain(migrateApp(description));
