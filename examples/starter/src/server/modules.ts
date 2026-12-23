import { appModules } from "@shivaedev/server/appModules.ts";
import { modules } from "#generated/server/modules.ts";

export const serverModules = appModules(modules);
