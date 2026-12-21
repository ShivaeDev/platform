import { Context } from "effect";

// A registration names the APNs environment its build was signed for, and each environment has its own host.
export const ApnsHosts = Context.Reference<{ readonly development: string; readonly production: string }>("@shivaedev/push/ApnsHosts", {
	defaultValue: () => ({ development: "https://api.sandbox.push.apple.com", production: "https://api.push.apple.com" }),
});
