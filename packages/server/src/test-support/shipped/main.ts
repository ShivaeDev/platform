import { appCommands } from "#adapters/appCommands.ts";

appCommands({ app: () => import("#test/shipped/app.ts"), web: () => import("#test/shipped/web.ts") });
