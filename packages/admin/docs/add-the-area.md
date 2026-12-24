# Add the admin area to an app that has none

An app made with `pnpm create @shivaedev/app` has all of this. You can copy the files from the [starter](https://github.com/ShivaeDev/platform/tree/main/examples/starter/src), whose paths are used here.

1. Name your sign-in, which needs [roles](https://github.com/ShivaeDev/platform/tree/main/packages/identity#give-people-roles), and your jobs in the [app's description](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs). The host then serves the Jobs, Users and Sessions pages:

   ```ts
   export const app = {
   	auth: AppAuth,
   	database: {},
   	jobs: { runIn: "worker" },
   	modules: appModules(modules),
   } satisfies AppDescription;
   ```

   The Jobs page shows every queue and schedule that a registration lists under `queues`. The People page can delete people. To let them [delete their own account](https://github.com/ShivaeDev/platform/tree/main/packages/identity#build-the-account-pages) as well, register `Account`.

2. Add the area to the app in `client/modules.ts`:

   ```ts
   import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
   import { adminScreens } from "#generated/client/adminScreens.ts";

   export const clientModules = clientApp([...modules, adminApp({ screens: adminScreens })]);
   ```

   The ready pages come with it. `pnpm generate` writes `adminScreens`, the list of every `adminScreen(...)` that your app exports. The menu starts with Users, goes on with your own pages in the order of their addresses, and ends with Errors, Jobs and Sessions.

3. Give an owner role the [permissions](https://github.com/ShivaeDev/platform/tree/main/packages/admin#choose-who-may-do-what), and [make the first owner](https://github.com/ShivaeDev/platform/tree/main/packages/identity#give-people-roles).
