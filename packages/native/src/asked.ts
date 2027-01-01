// What a page needs of each phone before it may use one of its senses. Google Play hides an app from a device without a feature, unless the app
// says that it works without it.
export const ASKED = {
	camera: {
		features: ["android.hardware.camera", "android.hardware.camera.autofocus"],
		permissions: ["android.permission.CAMERA"],
		purpose: "NSCameraUsageDescription",
	},
	microphone: {
		features: ["android.hardware.microphone"],
		permissions: ["android.permission.RECORD_AUDIO", "android.permission.MODIFY_AUDIO_SETTINGS"],
		purpose: "NSMicrophoneUsageDescription",
	},
} as const;
