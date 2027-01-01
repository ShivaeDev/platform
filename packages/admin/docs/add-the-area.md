# Add the admin area to a React app that has none

An app on Effect UI, such as a new one from `pnpm create @shivaedev/app`, [has the area by itself](https://github.com/ShivaeDev/platform/tree/main/packages/admin#use-the-area-on-effect-ui) once it has roles.

1. Name your sign-in, which needs [roles](https://github.com/ShivaeDev/platform/tree/main/packages/identity#give-people-roles), and your jobs in the [app's description](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs). The host then serves the ready pages:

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

   The ready pages come with it. `pnpm generate` writes `adminScreens`, the list of every `adminScreen(...)` that your app exports.

3. Give an owner role the [permissions](https://github.com/ShivaeDev/platform/tree/main/packages/admin#choose-who-may-do-what), and [make the first owner](https://github.com/ShivaeDev/platform/tree/main/packages/identity#give-people-roles).
