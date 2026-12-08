import { postgres } from "railway/iac";
import { webService } from "#railway/webService.ts";

const database = postgres("database");

// @ts-expect-error A web service names its database in its own env.
void webService("web", { start: "pnpm start" }, database);
