// What the updater's plugin must be told in every app. Empty addresses and the switches keep it from asking or telling its maker's service
// and from taking a page in any other way than the part's own download, which its native code checks with the public key.
export const UPDATER_SETTINGS = {
	allowManualBundleError: false,
	allowModifyAppId: false,
	allowModifyUrl: false,
	allowPreview: false,
	allowShakeChannelSelector: false,
	autoUpdate: false,
	channelUrl: "",
	"disableJSLogging": true,
	osLogging: false,
	resetWhenUpdate: true,
	shakeMenu: false,
	statsUrl: "",
	updateUrl: "",
} as const;
