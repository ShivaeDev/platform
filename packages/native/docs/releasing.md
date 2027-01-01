# Releasing to testers

`release` takes the app from a commit to Google Play's internal testing or to TestFlight. For Android it runs on a Mac or on Linux, so an agent in the cloud can do it. For iOS it needs a Mac.

```sh
pnpm shivaedev-native release android --build 8 --version 1.2.0
pnpm shivaedev-native release ios --build 8 --version 1.2.0
```

It asks for a checkout with everything in a commit. Run `sync` and commit `.gitignore` before the first release, because `sync` may add lines to it. The signed file stays in `android/releases/` or `ios/releases/`.

With `--dry-run` it uploads nothing. On iOS the signature still comes from Apple, so a dry run may also make a certificate or a provisioning profile in your account.

**A TestFlight build stops opening 90 days after its upload,** so release a new one to your testers before then.

## Where the keys live

Keys stay outside the repository. The command finds them through these variables:

| Variable                     | For     | What to set it to                                                                                  |
| ---------------------------- | ------- | -------------------------------------------------------------------------------------------------- |
| `ANDROID_SIGNING_STORE_FILE` | Android | The path of the keystore. Its password lies beside it                                              |
| `ANDROID_SIGNING_KEY_ALIAS`  | Android | The name of the key inside the keystore                                                            |
| `PLAY_SERVICE_ACCOUNT_FILE`  | Android | The path of the JSON key of a Google Cloud service account. A dry run goes without it              |
| `GOOGLE_SERVICES_FILE`       | Android | The path of `google-services.json`, only with the [`push` part](notifications.md#set-push-up-once) |
| `JAVA_HOME`                  | Android | The folder of a JDK from 21 to 27                                                                  |
| `ANDROID_HOME`               | Android | The folder of the Android SDK                                                                      |
| `APPLE_API_KEY_ID`           | iOS     | The ID of an App Store Connect team key                                                            |
| `APPLE_API_ISSUER_ID`        | iOS     | The Issuer ID above the team keys                                                                  |
| `APPLE_API_KEY_FILE`         | iOS     | The path of the key's `.p8` file, unless it is `~/.appstoreconnect/private_keys/AuthKey_<ID>.p8`   |
| `APPLE_TEAM_ID`              | iOS     | Your team id, only when the declaration has no `association.appleTeam`                             |

The variables hold names and paths and no secret, so keep them in a file beside your keys, with full paths and one `NAME=value` on each line. Load it before a release:

```sh
set -a; . ~/keys/notes.env; set +a
```

**Back up the keystore, its password and the `.p8` file in a password manager.** Apple offers the `.p8` for download only once.

## The first Android release

1. Create a [Google Play developer account](https://play.google.com/console/signup).
2. In [Play Console](https://play.google.com/console), choose **Create app** and enter the name and the `id` of your declaration as the package name.
3. Install JDK 21 and the Android SDK, with [Android Studio or its command line tools](https://developer.android.com/studio). Set `JAVA_HOME` and `ANDROID_HOME`.
4. Make your upload key, which proves to Google that a build is yours, and a password for it. The password lies beside the keystore, in a file of the same name that ends in `.password`:

   ```sh
   mkdir -p -m 700 ~/keys
   openssl rand -hex 24 > ~/keys/notes-upload.password
   "$JAVA_HOME/bin/keytool" -genkeypair -keystore ~/keys/notes-upload.jks -storepass:file ~/keys/notes-upload.password -alias notes-upload -dname "CN=Notes" -keyalg RSA -keysize 2048 -validity 10000
   ```

5. Make the first file. Google Play takes the first build of an app only by hand, so this is a dry run:

   ```sh
   pnpm shivaedev-native release android --build 1 --version 1.0.0 --dry-run
   ```

6. In Play Console, open **Test and release > Testing > Internal testing**, create a release, upload the file that the command named, and roll it out.
7. If the declaration has an `association`, copy the SHA-256 fingerprint of the **app signing key** from Play Console's page on Play app signing into `playCertificates`, commit, and deploy your site. It is not the upload key's fingerprint, because Google signs the app again. **Do this before your testers install the app:** until Android reads the file again, which can take until the next update of the app, your links open the browser.
8. On the **Testers** tab, add your testers' email addresses and send them the link it shows. The link can take several hours to work the first time.
9. Let the command upload the next builds. In the [Google Cloud console](https://console.cloud.google.com), create a project, enable the **Google Play Android Developer API**, create a service account under **IAM & Admin > Service Accounts**, and add a JSON key under its **Keys** tab. Then invite the service account's email address in Play Console under **Users and permissions**, with **View app information** and **Release apps to testing tracks** for your app.

While Google Play still counts the app as a draft, the command says so, and you roll each build out in Play Console yourself.

### When something waits in Play Console

Google Play sends the changes of an app for review together, so an upload could take along a public release that you only saved. **Send or discard everything under Publishing overview before you release.** The command sees releases, but not other changes, such as a new store listing. It stops while a release on another track is in one of these states:

- **Not sent for review:** send it or discard it.
- **In review:** wait until the review ends.
- **Approved and not published:** wait for its planned day, or discard it. Do not publish it only to get a test build out.

The new release replaces one on internal testing that waits there, unless that one is in review: then the command stops until the review ends.

## The first iOS release

1. Join the [Apple Developer Program](https://developer.apple.com/programs/enroll/).
2. Install Xcode 27 or newer from the App Store and open it once. The `tabBar` part needs [27.1 or later](tab-bar.md).
3. Register the `id` of your declaration as an App ID under [Certificates, Identifiers & Profiles > Identifiers](https://developer.apple.com/account/resources/identifiers/list). With an `association`, tick **Associated Domains**. With the `push` part, do the [steps for the iPhone](notifications.md#set-push-up-once) too, and with `ios.widgets` those for [widgets](widgets.md#on-the-iphone).
4. In [App Store Connect](https://appstoreconnect.apple.com), choose **Apps > + > New App** and pick that bundle id.
5. Make a key under **Users and Access > Integrations > App Store Connect API > Team Keys**, with **Admin** access, because developers report that Apple refuses to sign for a lower role. Download the `.p8` file into `~/.appstoreconnect/private_keys/` and note the key's ID and the Issuer ID.
6. In **Xcode > Settings > Accounts**, sign in, select your team, choose **Manage Certificates** and add an **Apple Distribution** certificate. Export it with a password and back it up too.
7. If the declaration has an `association`, deploy your site. An iPhone reads the site's file when it installs the app.
8. Release the first build:

   ```sh
   pnpm shivaedev-native release ios --build 1 --version 1.0.0
   ```

9. Apple processes the build, usually within half an hour. With the `updates` part, first [tell Apple about it](page-updates.md#tell-apple). Then add your testers under **TestFlight** in App Store Connect. People with a user in your account get the build at once; for everybody else Apple reviews the first build.

## When a release fails

A refusal that says "Nothing was built or uploaded" lists what to do. After the build began, the last line says where it is:

- **The store released nothing.** Remove the cause and run the command again.
- **The store may have received the build.** Wait half an hour and run the same command again. It stops at once if the store has the build.

### Maven Central answers 429

Maven Central counts the downloads of an address, and computers in the cloud share theirs. Google keeps a copy of Maven Central. Let Gradle take it from there on that computer, with this file as `~/.gradle/init.d/mirror.gradle`:

```groovy
allprojects {
    [buildscript.repositories, repositories]*.withType(MavenArtifactRepository) {
        if (it.url.host == 'repo.maven.apache.org') it.url = 'https://maven-central.storage-download.googleapis.com/maven2/'
    }
}
```

### A permission nobody declared

The release stops when the signed app asks for a permission that neither the declaration nor a plugin in your `package.json` names, because a library behind a plugin brought it. Decide on it in the Android manifest of [a plugin of your own](own-plugins.md): name the permission to keep it, or remove it with `tools:node="remove"`.

A removal reaches only the manifests merged after its own, and plugins merge in the order of their names. So `@app/notes-phone` can remove a permission that `@capacitor/haptics` names, and `notes-phone` cannot.

On iOS a question to the person, such as `NSCameraUsageDescription`, stops the release in the same way. Name the camera and the microphone under [`asks`](../README.md#use-the-camera-and-the-microphone), and any other under [`ios.purposes`](own-plugins.md#what-ios-asks-the-person).

## Try a signed bundle on a phone

Google's `bundletool` makes the app that a phone installs from the bundle, as Google Play does. [Install it](https://developer.android.com/tools/bundletool), connect the phone, remove the app from it if it came from Google Play, and run:

```sh
bundletool build-apks --connected-device --bundle android/releases/com.example.notes-1.2.0-8.aab --output notes.apks --ks ~/keys/notes-upload.jks --ks-key-alias notes-upload
bundletool install-apks --apks notes.apks
```

This app carries your upload key's signature and not Google Play's, so your site's links do not open it.
