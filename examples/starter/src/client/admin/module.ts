import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
import { jobsScreen } from "@shivaedev/admin/client/jobsScreen.ts";
import { sessionsScreen } from "@shivaedev/admin/client/sessionsScreen.ts";
import { usersScreen } from "@shivaedev/admin/client/usersScreen.ts";
import { AdminShell } from "#client/admin/Shell.tsx";
import { adminScreens } from "#generated/client/adminScreens.ts";

export const adminModule = adminApp({ screens: [...adminScreens, jobsScreen, sessionsScreen, usersScreen], shell: AdminShell });
