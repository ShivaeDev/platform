import { Option, Schema } from "effect";
import type { RecordedLog } from "@shivaedev/test-story/server/logRecorder.ts";

const SettingFields = Schema.Struct({ live: Schema.optionalKey(Schema.String), setting: Schema.String, wanted: Schema.String });
const settingFields = Schema.decodeUnknownOption(SettingFields);

export interface SettingWarning extends Schema.Schema.Type<typeof SettingFields> {
	readonly message: unknown;
}

export function settingWarnings(logs: readonly RecordedLog[]): SettingWarning[] {
	return logs.flatMap(({ level, message }) => {
		const [text, fields] = Array.isArray(message) ? message : [message];
		const decoded = settingFields(fields);
		return level === "Warn" && Option.isSome(decoded) ? [{ ...decoded.value, message: text }] : [];
	});
}
