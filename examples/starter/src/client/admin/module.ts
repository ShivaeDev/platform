import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
import { AdminShell } from "#client/admin/Shell.tsx";
import { adminScreens } from "#generated/client/adminScreens.ts";

export const adminModule = adminApp({ screens: adminScreens, shell: AdminShell });
