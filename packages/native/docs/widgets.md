# Widgets on the home screen

A widget is native code that the phone runs without your page, so it needs a store build. Write it in Kotlin for Android and in Swift for the iPhone.

## On Android

A widget is a receiver. It goes into the manifest of a [native plugin of your own](own-plugins.md) with its layouts, and the declaration has nothing to add.

## On the iPhone

A widget is an app of its own inside your app. Name the folder that holds its Swift files:

```ts
export const nativeApp = defineNativeApp({
	// the keys above
	ios: { widgets: "native/widgets" },
});
```

1. Write the widgets into that folder. One file has the `@main` of a `Widget` or a `WidgetBundle`:

   ```swift
   import SwiftUI
   import WidgetKit

   @main
   struct NotesWidgets: WidgetBundle {
       var body: some Widget {
           NewestNote()
       }
   }
   ```

2. Register a second App ID with `.widgets` behind your `id`, such as `com.example.notes.widgets`, in [Certificates, Identifiers & Profiles](https://developer.apple.com/account/resources/identifiers/list). It needs no capability.
3. Run `sync` and open the project in Xcode.

`sync` makes the target, its `Info.plist` and its entitlements. Xcode compiles every Swift file in the folder and takes its asset catalogs, texts and `PrivacyInfo.xcprivacy` along. It reads the folder itself, so an edit in Xcode changes your file, and a new file needs no `sync`. `release` gives the widgets the app's version, signs them and checks the signature.

The app runs on iOS 16.4, so put what needs a later one, such as a button in a widget, behind `if #available(iOS 17, *)`.

## Share data with the app

The widgets and the app share the app's Keychain and nothing else. A plugin of your own can put there what the widgets show, and the widgets can read it and change it. Give an item the accessibility `kSecAttrAccessibleAfterFirstUnlock` or its `ThisDeviceOnly` form, or a widget cannot read it while the phone is locked.

A widget can call your host as the person who is signed in. The saved login is the generic password with the account `capacitor-storage_<id>.session:<origin>`, and its value is the token as a JSON string. It can be read only while the phone is unlocked, so keep what the widget showed last for the time in between.

When the app has something new, its plugin asks for a drawing with `WidgetCenter.shared.reloadAllTimelines()`.
