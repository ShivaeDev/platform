import { postgres } from "railway/iac";
import { workerService } from "#railway/workerService.ts";

const database = postgres("database");

// @ts-expect-error A worker service names its database in its own env.
void workerService("worker", { start: "pnpm worker" }, database);
