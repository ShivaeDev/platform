import { expect } from "vitest";
import { requiresTls } from "#test/app-host/requiresTls.ts";
import { postgresHost } from "#test/app-host/story.ts";

postgresHost.it(
	"sslmode=require connects the host's database only over TLS, or refuses startup when the server lacks TLS",
	[requiresTls],
	function* ({ connectionSecurity, serverOffersTls }) {
		expect(yield* connectionSecurity()).toBe((yield* serverOffersTls()) ? "TLS" : "refused because the server lacks TLS");
	},
);
