import { appModules } from "@shivaedev/server/appModules.ts";
import { modules } from "#generated/server/modules.ts";
import { serverRegistration } from "#server/registration.ts";

export const serverModules = appModules([serverRegistration(modules), ...modules]);
