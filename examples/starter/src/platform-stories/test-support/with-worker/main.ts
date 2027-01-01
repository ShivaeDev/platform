import { appCommands } from "@shivaedev/server/adapters/appCommands.ts";

appCommands({ app: () => import("#platform-stories/test-support/with-worker/app.ts"), web: () => import("#server/web.ts") });
