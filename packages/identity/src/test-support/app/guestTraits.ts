import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { SessionUser } from "#identity.ts";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";
import { accountPreferencesStore } from "#server/account-preferences/store.ts";
import { defineAuth } from "#server/better-auth/define.ts";
import { mountedUserProvisioning } from "#server/better-auth/mountedUserProvisioning.ts";
import { UserProvisioning } from "#server/UserProvisioning.ts";
import { DEFAULT_ROLE, GUESTS } from "#test/app/database.ts";
import { refusesToHandOver } from "#test/app/projectHandOver.ts";
import { Roles } from "#test/app/roles.ts";
import { changeSettings } from "#test/app/settings.ts";
import { app, configured } from "#test/app/story.ts";

export const guestsMayTry = app.trait(
	"configured",
	"a visitor may try the app as a guest, and finds a note of their own and of Nora, who is made up",
	(state) => {
		const { settings } = state;
		const auth = defineAuth({ defaultRole: DEFAULT_ROLE, guests: GUESTS, options: settings.base, roles: Roles });
		const prepareGuest = Effect.gen(function* () {
			const { id, name } = yield* SessionUser;
			const { timezone } = yield* (yield* AccountPreferencesStore).get(id);
			const nora = yield* (yield* UserProvisioning).createGuest("Nora");
			const sql = yield* SqlClient.SqlClient;
			state.accounts.set("Nora", { cookie: "", credential: "", session: "", user: nora });
			yield* sql`insert into notes (title, share_token, user_id) values (${`${name}'s note, made in ${timezone}`}, 'token', ${id}), ('Nora''s note', 'token', ${nora.id})`;
		}).pipe(Effect.provide([mountedUserProvisioning(auth), accountPreferencesStore]), Effect.scoped, Effect.orDie);
		changeSettings(settings, { guests: GUESTS, mount: { prepareGuest } });
	},
);

export const guestsCannotBePrepared = configured("making the first data of a guest fails", {
	mount: { prepareGuest: Effect.fail({ code: "NOT_PREPARED", message: "There is no example today" }) },
});

export const robinCannotBeHandedOver = configured("the app's hand-over fails for robin and for nobody else", {
	handOvers: refusesToHandOver("Robin"),
});
