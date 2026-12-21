export function googleServicesOf(names: readonly string[]) {
	const client = names.map((name, index) => ({
		"api_key": [{ "current_key": "not-a-real-key" }],
		"client_info": { "android_client_info": { "package_name": name }, "mobilesdk_app_id": `1:000000000000:android:000000000000000${index}` },
		"oauth_client": [],
		services: { "appinvite_service": { "other_platform_oauth_client": [] } },
	}));
	return {
		client,
		"configuration_version": "1",
		"project_info": { "project_id": "not-a-real-project", "project_number": "000000000000", "storage_bucket": "not-a-real-project.invalid" },
	};
}

// Firebase's settings for an app that no Firebase project has. Google's build plugin takes them, and Google would refuse them.
export function googleServicesFor(id: string, debug = `${id}.debug`): string {
	return JSON.stringify(googleServicesOf([id, debug]));
}
