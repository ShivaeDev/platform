import { failuresFor } from "@shivaedev/agent/failures.ts";

export const { protocol: protocolFailure, rejected, unavailable } = failuresFor("pi");
