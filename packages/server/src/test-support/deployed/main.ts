import { appCommands } from "#adapters/appCommands.ts";

appCommands({ app: () => import("#test/deployed/app.ts"), web: () => import("#test/deployed/web.ts") });
