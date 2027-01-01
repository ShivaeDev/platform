import { appCommands } from "@shivaedev/server/adapters/appCommands.ts";

// The command line of the server: `main.ts setup`, `migrate` or `start`. Each command imports only what it needs.
appCommands({ app: () => import("#server/app.ts"), web: () => import("#server/web.ts") });
