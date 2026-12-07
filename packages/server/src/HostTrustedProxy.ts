import { Context } from "effect";

export const HostTrustedProxy = Context.Reference<string | undefined>("@shivaedev/server/HostTrustedProxy", { defaultValue: () => undefined });
