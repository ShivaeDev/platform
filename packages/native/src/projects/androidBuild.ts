export function mainActivity(id: string): string {
	return `package ${id};

import android.os.Bundle;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
    }
}
`;
}

export function appBuildGradle(id: string): string {
	const keychain = `${id}-android-upload`;
	return `apply plugin: 'com.android.application'

def releaseRequested = gradle.startParameter.taskNames.any { it.toLowerCase().contains('release') }
def storePath = System.getenv('ANDROID_SIGNING_STORE_FILE')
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
        applicationId "${id}"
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
            applicationIdSuffix '.debug'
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
`;
}
