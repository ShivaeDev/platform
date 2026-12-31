---
"@shivaedev/identity": minor
---

### Breaking

- An app registers people's time zone, language and units with one line, `export const preferencesRegistration = accountPreferences() satisfies AppModule`, with `accountPreferences` from `@shivaedev/identity/server/accountPreferences.ts`. It makes its own tables, so `accountPreferencesMigration` and `pastZonesMigration` are gone. Delete the migrations that only ran them; tables that exist stay as they are. A migration of yours that works with these tables creates `identity_account_preferences (id text primary key, locale text not null, timezone text not null, units text not null)` itself. `accountPreferences({ dayStart: 240 })` replaces `AccountDayStart` in the registration. The store and the clock join the `ports`, so the services and the ports of every module can use them. Edit the migration in place: where it ran already, it does not run again.
