import { EXTENSION } from "#projects/push/extensionId.ts";

// Ids of Xcode's own length that no object of Capacitor's project has.
function fixed(number: number): string {
	return `A1C0DE0000000000000001${String(number).padStart(2, "0")}`;
}

const APP_TARGET = "504EC3031FED79650016851F /* App */";
const PROJECT = "504EC2FC1FED79650016851F /* Project object */";

const KEY = `${fixed(1)} /* PushKey.swift */`;
const SEAL = `${fixed(2)} /* PushSeal.swift */`;
const SERVICE = `${fixed(3)} /* NotificationService.swift */`;
const CENTER = `${fixed(4)} /* PushNotifications.swift */`;
const INFO = `${fixed(5)} /* Info.plist */`;
const ENTITLEMENTS = `${fixed(6)} /* Push.entitlements */`;
const PRODUCT = `${fixed(7)} /* ${EXTENSION}.appex */`;
const KEY_IN_APP = `${fixed(11)} /* PushKey.swift in Sources */`;
const CENTER_IN_APP = `${fixed(12)} /* PushNotifications.swift in Sources */`;
const KEY_IN_EXTENSION = `${fixed(13)} /* PushKey.swift in Sources */`;
const SEAL_IN_EXTENSION = `${fixed(14)} /* PushSeal.swift in Sources */`;
const SERVICE_IN_EXTENSION = `${fixed(15)} /* NotificationService.swift in Sources */`;
const EMBEDDED = `${fixed(16)} /* ${EXTENSION}.appex in Embed Foundation Extensions */`;
const GROUP = `${fixed(21)} /* ${EXTENSION} */`;
const TARGET = `${fixed(22)} /* ${EXTENSION} */`;
const SOURCES = `${fixed(23)} /* Sources */`;
const EMBED = `${fixed(24)} /* Embed Foundation Extensions */`;
const PROXY = `${fixed(25)} /* PBXContainerItemProxy */`;
const DEPENDENCY = `${fixed(26)} /* PBXTargetDependency */`;
const CONFIGURATIONS = `${fixed(27)} /* Build configuration list for PBXNativeTarget "${EXTENSION}" */`;
const DEBUG = `${fixed(28)} /* Debug */`;
const RELEASE = `${fixed(29)} /* Release */`;

export const XCODE_OBJECTS = {
	APP_TARGET,
	CENTER,
	CENTER_IN_APP,
	CONFIGURATIONS,
	DEBUG,
	DEPENDENCY,
	EMBED,
	EMBEDDED,
	ENTITLEMENTS,
	GROUP,
	INFO,
	KEY,
	KEY_IN_APP,
	KEY_IN_EXTENSION,
	PRODUCT,
	PROJECT,
	PROXY,
	RELEASE,
	SEAL,
	SEAL_IN_EXTENSION,
	SERVICE,
	SERVICE_IN_EXTENSION,
	SOURCES,
	TARGET,
} as const;
