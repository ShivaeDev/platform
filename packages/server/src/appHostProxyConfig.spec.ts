import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { invalidTrust } from "#test/app-host/options.ts";
import { environment, host, startupFails } from "#test/app-host/story.ts";

for (const value of [
	"10.0.0.0/33",
	"2001:db8::/129",
	"10.0.0.0/-1",
	"10.0.0.0/1.5",
	"10.0.0.0/",
	"10.0.0.0/24/1",
	"10.0.0.0/nope",
	"10.0.0.999/24",
	"2001:db8::gg/64",
	"10.0.0.1,",
	"10.0.0.1,,::1",
	"",
	" ",
	"*",
	"proxy.example",
]) {
	host.it(
		`TRUSTED_PROXY ${JSON.stringify(value)} fails startup with a config error before migrations, routes or services run`,
		[invalidTrust, startupFails, environment({ "TRUSTED_PROXY": value })],
		function* ({ serviceLifecycle, startup }) {
			yield* outcomes([
				["construction steps", () => serviceLifecycle(), []],
				["startup", () => startup(), "failed with config error"],
			]);
		},
	);
}
