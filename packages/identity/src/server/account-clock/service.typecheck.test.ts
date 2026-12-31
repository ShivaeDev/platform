import { DateTime, Effect, type Layer } from "effect";
import { expectTypeOf } from "vitest";
import type { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { Day } from "#day.ts";
import { AccountClock } from "#server/account-clock/service.ts";
import type { AccountPreferencesStore } from "#server/account-preferences/service.ts";

expectTypeOf<Layer.Services<typeof AccountClock.layer>>().toEqualTypeOf<typeof AccountPreferencesStore.Identifier>();

const day = Effect.flatMap(AccountClock, (clock) => clock.today("account"));
const range = Effect.flatMap(AccountClock, (clock) => clock.boundsOfDay("account", Day.make("2026-03-08")));
expectTypeOf<Effect.Error<typeof day>>().toEqualTypeOf<AuthUnavailable>();
expectTypeOf<Effect.Error<typeof range>>().toEqualTypeOf<AuthUnavailable>();
expectTypeOf<Effect.Services<typeof day | typeof range>>().toEqualTypeOf<typeof AccountClock.Identifier>();

// @ts-expect-error a date cut from an ISO text is the day in UTC, not the person's
Effect.flatMap(AccountClock, (clock) => clock.boundsOfDay("account", new Date(0).toISOString().slice(0, 10)));
// @ts-expect-error today is always now; the day of another moment is dayOfMoment
Effect.flatMap(AccountClock, (clock) => clock.today("account", DateTime.fromEpochSeconds(0)));
