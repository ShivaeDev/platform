import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
import { AdminShell } from "#client/admin/Shell.tsx";
import { jobsScreen, sessionsScreen, usersScreen } from "#client/admin/screens.tsx";
import { statisticsScreen } from "#modules/notes/client/admin/statisticsScreen.tsx";

// The order of the screens is the order of the shell's navigation, and the admin index opens the first one the viewer may see.
export const adminArea = adminApp({ screens: [jobsScreen, usersScreen, sessionsScreen, statisticsScreen], shell: AdminShell });
