import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
import { ReadStatistics } from "#ReadStatistics.ts";

export class StatisticsPermission extends permissionMiddleware<StatisticsPermission>()("app/StatisticsPermission", ReadStatistics) {}
