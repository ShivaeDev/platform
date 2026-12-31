import { appCommands } from "@shivaedev/server/adapters/appCommands.ts";

appCommands({ app: () => import("#server/app.ts"), web: () => import("#server/web.ts") });
