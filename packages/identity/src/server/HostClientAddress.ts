import { Context } from "effect";
import type { ClientAddressOptions } from "#server/clientAddress.ts";

// Outside a host nothing is trusted, so forwarding headers never pick the client.
export const HostClientAddress = Context.Reference<ClientAddressOptions>("@shivaedev/identity/HostClientAddress", { defaultValue: () => ({}) });
