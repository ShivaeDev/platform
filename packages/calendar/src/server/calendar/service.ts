import { Aead, SecureRandom } from "effect/crypto";
import { SqlClient } from "effect/sql";
import { defineService } from "@shivaedev/service/defineService.ts";
import { ColumnKey } from "@shivaedev/sql/ColumnKey.ts";
import { CalendarConnections } from "#server/CalendarConnections.ts";
import { CalendarSignIns } from "#server/CalendarSignIns.ts";
import { appOrigin } from "#server/calendar/appOrigin.ts";
import { busy } from "#server/calendar/busy.ts";
import { connect } from "#server/calendar/connect.ts";
import { connection } from "#server/calendar/connection.ts";
import { disconnect } from "#server/calendar/disconnect.ts";
import { finish } from "#server/calendar/finish.ts";
import { put } from "#server/calendar/put.ts";
import { remove } from "#server/calendar/remove.ts";
import { GoogleCalendar } from "#server/GoogleCalendar.ts";

export const Calendar = defineService({
	id: "@shivaedev/calendar/Calendar",
	initialize: appOrigin,
	methods: (origin) => ({ busy, connect: connect(origin), connection, disconnect, finish, put, remove }),
	requires: [Aead.Aead, SecureRandom.SecureRandom, SqlClient.SqlClient, ColumnKey, CalendarConnections, CalendarSignIns, GoogleCalendar],
});
