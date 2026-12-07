import { Logger, Option, Schema } from "effect";

const SettingFields = Schema.Struct({ live: Schema.optionalKey(Schema.String), setting: Schema.String, wanted: Schema.String });
const settingFields = Schema.decodeUnknownOption(SettingFields);

export interface SettingWarning extends Schema.Schema.Type<typeof SettingFields> {
	readonly message: unknown;
}

export function settingWarningRecorder(warnings: SettingWarning[]) {
	return Logger.make(({ logLevel, message }) => {
		const [text, fields] = Array.isArray(message) ? message : [message];
		const decoded = settingFields(fields);
		if (logLevel === "Warn" && Option.isSome(decoded)) {
			warnings.push({ ...decoded.value, message: text });
		}
	});
}
