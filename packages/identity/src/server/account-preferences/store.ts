import { Layer } from "effect";
import { PastZoneRows } from "#server/account-preferences/PastZoneRows.ts";
import { AccountPreferenceRows } from "#server/account-preferences/Rows.ts";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";

export const accountPreferencesStore = AccountPreferencesStore.layer.pipe(Layer.provide([AccountPreferenceRows.layer, PastZoneRows.layer]));
