import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
import { AdminShell } from "#client/admin/Shell.tsx";
import { modules } from "#generated/client/modules.ts";

export const adminModule = adminApp({ modules, shell: AdminShell });
