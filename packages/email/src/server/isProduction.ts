import { Config } from "effect";

// Deployments set other names such as staging, so any value but "production" keeps development behavior instead of failing startup.
export const isProduction = Config.String("NODE_ENV").pipe(
	Config.withDefault("development"),
	Config.map((environment) => environment === "production"),
);
