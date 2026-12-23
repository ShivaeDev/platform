import { appCommands } from "#adapters/appCommands.ts";

appCommands({ app: () => import("#test/shipped-app/app.ts"), web: () => import("#test/shipped-app/web.ts") });
