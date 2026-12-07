import { Context } from "effect";
import type { ClientAddressOptions } from "@shivaedev/identity/server/clientAddress.ts";

// Outside a host nothing is trusted, so forwarding headers never pick the client.
export const HostClientAddress = Context.Reference<ClientAddressOptions>("@shivaedev/server/HostClientAddress", { defaultValue: () => ({}) });
