import { Context } from "effect";

export interface ApnsHost {
	readonly channels: string;
	readonly messages: string;
}

// A registration names the APNs environment its build was signed for, and each environment has its own hosts.
export const ApnsHosts = Context.Reference<Readonly<Record<"development" | "production", ApnsHost>>>("@shivaedev/push/ApnsHosts", {
	defaultValue: () => ({
		development: { channels: "https://api-manage-broadcast.sandbox.push.apple.com:2195", messages: "https://api.sandbox.push.apple.com" },
		production: { channels: "https://api-manage-broadcast.push.apple.com:2196", messages: "https://api.push.apple.com" },
	}),
});
