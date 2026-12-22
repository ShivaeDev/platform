import { noReleaseReason } from "#projects/noReleaseReason.ts";
import type { ProjectPart } from "#projects/Part.ts";

function manifestPlaceholders(parts: readonly ProjectPart[], suffix: string, indent: string): string {
	const values = parts.flatMap(({ android }) => Object.entries(android?.placeholders ?? {}));
	return values.length === 0 ? "" : `\n${indent}manifestPlaceholders = [${values.map(([name, value]) => `${name}: '${value}${suffix}'`).join(", ")}]`;
}

// A task that builds every variant names no release, so the variant is taken away as well.
function refusal(parts: readonly ProjectPart[]): string {
	const reason = noReleaseReason(parts);
	return reason === undefined
		? ""
		: `
if (releaseRequested) {
    throw new GradleException('${reason}')
}

androidComponents {
    beforeVariants(selector().withBuildType('release')) { it.enable = false }
}
`;
}

export function appBuildGradle(id: string, parts: readonly ProjectPart[]): string {
	const keychain = `${id}-android-upload`;
	return `apply plugin: 'com.android.application'

def releaseRequested = gradle.startParameter.taskNames.any { it.toLowerCase().contains('release') }
${refusal(parts)}def storePath = System.getenv('ANDROID_SIGNING_STORE_FILE')
def signingAlias = System.getenv('ANDROID_SIGNING_KEY_ALIAS')
def signingPassword = null
if (releaseRequested) {
    if (storePath && signingAlias) {
        def lookup = ['security', 'find-generic-password', '-s', '${keychain}', '-a', signingAlias, '-w'].execute()
        def found = lookup.text.trim()
        signingPassword = lookup.waitFor() == 0 ? found : null
    }
    if (!signingPassword) {
        throw new GradleException('A release build needs ANDROID_SIGNING_STORE_FILE, ANDROID_SIGNING_KEY_ALIAS and the keystore password in the login Keychain, as service ${keychain} with the alias as its account.')
    }
}

android {
    namespace = "${id}"
    compileSdk = rootProject.ext.compileSdkVersion
    defaultConfig {
        applicationId "${id}"${manifestPlaceholders(parts, "", " ".repeat(8))}
        minSdkVersion rootProject.ext.minSdkVersion
        targetSdkVersion rootProject.ext.targetSdkVersion
        versionCode = (project.findProperty('appBuild') ?: '1').toInteger()
        versionName = project.findProperty('appVersion') ?: '1.0.0'
        aaptOptions {
            // Capacitor's own pattern: aapt would otherwise leave out web files whose names start with an underscore.
            ignoreAssetsPattern = '!.svn:!.git:!.ds_store:!*.scc:.*:!CVS:!thumbs.db:!picasa.ini:!*~'
        }
    }
    signingConfigs {
        release {
            if (signingPassword) {
                storeFile file(storePath)
                storePassword signingPassword
                keyAlias signingAlias
                keyPassword signingPassword
            }
        }
    }
    buildTypes {
        debug {
            applicationIdSuffix '.debug'${manifestPlaceholders(parts, ".debug", " ".repeat(12))}
            versionNameSuffix '-debug'
        }
        release {
            signingConfig signingConfigs.release
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
        }
    }
}

repositories {
    flatDir {
        dirs '../capacitor-cordova-android-plugins/src/main/libs', 'libs'
    }
}

dependencies {
    implementation fileTree(include: ['*.jar'], dir: 'libs')
    implementation "androidx.appcompat:appcompat:$androidxAppCompatVersion"
    implementation "androidx.coordinatorlayout:coordinatorlayout:$androidxCoordinatorLayoutVersion"
    implementation "androidx.core:core-splashscreen:$coreSplashScreenVersion"
    implementation project(':capacitor-android')
    implementation project(':capacitor-cordova-android-plugins')
}

apply from: 'capacitor.build.gradle'
${parts.map(({ android }) => android?.gradle ?? "").join("")}`;
}
