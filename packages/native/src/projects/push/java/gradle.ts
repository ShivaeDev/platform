export const PLUGIN_SERVICE = "com.capacitorjs.plugins.pushnotifications.MessagingService";
const PLUGIN_PROJECT = ":capacitor-push-notifications";

// The plugin keeps Google's library to itself, so the app asks for the same version of it. Without its own line for androidx.core the app
// compiles against an older one that cannot promote a notification. Android draws only the shape of the icon, and the
// mark fills the middle 60% of its picture, where an icon has only a narrow margin.
export const PUSH_GRADLE = `
def pushPlugin = evaluationDependsOn('${PLUGIN_PROJECT}')
dependencies {
    implementation "androidx.core:core:\${rootProject.ext.androidxCoreVersion}"
    implementation "com.google.firebase:firebase-messaging:\${pushPlugin.ext.firebaseMessagingVersion}"
}
apply plugin: 'com.google.gms.google-services'
`;

// Google's library would fetch a token at the first start, before the app has asked anybody.
export const PUSH_COMPONENTS = `
        <service
            android:name="${PLUGIN_SERVICE}"
            tools:node="remove" />

        <service
            android:name=".PushService"
            android:exported="false">
            <intent-filter>
                <action android:name="com.google.firebase.MESSAGING_EVENT" />
            </intent-filter>
        </service>

        <receiver
            android:name=".PushAnswer"
            android:exported="false" />

        <meta-data android:name="firebase_messaging_auto_init_enabled" android:value="false" />
`;

export const PUSH_ICON = `<?xml version="1.0" encoding="utf-8"?>
<inset xmlns:android="http://schemas.android.com/apk/res/android"
    android:drawable="@drawable/app_mark"
    android:inset="-25%" />
`;
