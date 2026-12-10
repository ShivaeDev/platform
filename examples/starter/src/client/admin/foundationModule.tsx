import { clientModule } from "@shivaedev/react/client/module.ts";
import { jobsScreen, sessionsScreen, usersScreen } from "#client/admin/screens.tsx";

export const foundationModule = clientModule({}, () => ({}), { admin: [jobsScreen, usersScreen, sessionsScreen] });
