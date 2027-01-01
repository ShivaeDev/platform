# The wire format

What this package sends and `@shivaedev/native` reads, for whoever changes one of them.

## The sealed text

The sealed text is `base64(nonce || ciphertext || tag)`: AES-256-GCM with the device key, a random 12-byte nonce, a 16-byte tag and no associated data. This is CryptoKit's `AES.GCM.SealedBox(combined:)`, and Java's `AES/GCM/NoPadding` output with the nonce in front. Inside is UTF-8 JSON with one-letter keys: `i` the message id, `t` the title, `b` the body, and when present `r` the route, `c` the action set, `a` the answer token, `k` the kind of news, `n` its label and `s` the time it was sent. A message that stays also has `e`, the end of its lifetime, and may have `h`, the word beside the camera, `g`, the progress from 0 to 1, and `d`, the time to count down to. `u` is `quiet` or `urgent`, and `o` names a sound of the app. `q` is `true` when the person wants no sound of the kind on their iPhone; Android leaves that to its own settings. `p` is the address of a picture, or its path on the host. Times are milliseconds since 1970. `SealedMessage` in `@shivaedev/push/wire.ts` describes it. An iPhone stacks the notifications of one `k`. An Android phone uses `i` as the notification's tag, which is what hides a duplicate there.

A decoder on the phone side can check itself against this fixed example. The device key `AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=` (the bytes 0 to 31) and the nonce `oKGio6Slpqeoqaqr` (the bytes 0xA0 to 0xAB) seal the plaintext

```text
{"b":"The fern needs water","i":"00000000-0000-4000-8000-000000000000","r":"/notes/fern","t":"Water the plants"}
```

into

```text
oKGio6SlpqeoqaqrnToeD3/pVtcHReG2dRTgsBXJPWOywCMY+XwEql3CVzvwRnfPnxJjDW+xNPg5Sq7Ndyt2ZVrgKk5sbjtulEC1gISMtV8Ah8jChsDFOqCgo86oeITCoLP3WMJXSriLuBr1++FZi3fG6rvut2c+8fvPVV80fEUN+cWka+v59nXBLvc=
```

## What reaches the phone

| Through | The sealed text is in | The placeholder is in                           |
| ------- | --------------------- | ----------------------------------------------- |
| APNs    | `s`, beside `aps`     | `aps.alert`, with `mutable-content` set to 1    |
| FCM     | `data.s`              | `data.pt` for the title, `data.pb` for the body |

A message that stays starts a Live Activity on an iPhone that registered `starts`. Its `attributes-type` is `StandingNotice`, and its attributes are the sealed text as `s` and the placeholder as `t` and `b`. The content state is empty at first. A change puts a new sealed text into its `s`, and the app may set its `t` and `b` to show an answer. The Live Activity listens to a channel of its own, in `input-push-channel`, and an `end` on that channel takes it away.

On Android a withdrawal goes through FCM, as `data.w` and without a placeholder. Its sealed text is the JSON of `SealedWithdrawal`: the phone removes every notification of the kind `k` that was sent at `s` or before, and leaves a newer one alone, because Google keeps no order.

A change of what stands goes through FCM as `data.u`, also without a placeholder. Its sealed text is a whole message: the phone draws it in place of every notification of the kind `k` that stays and was sent before `s`, and keeps the end that each of them had.

FCM gets a data message only, so an Android app has to show the notification itself.

## Register and answer

The phone makes 32 random bytes as its key and keeps them out of backups and transfers to another phone. Its registration is `{ platform: "ios", token, key, apns, starts }` or `{ platform: "android", token, key }`, with the key in standard base64. `apns` is `development` for a build from Xcode and `production` otherwise. `starts` is the push-to-start token for `StandingNotice` in hexadecimal digits, `null` where no Live Activity may start, and left out while iOS has not told it yet: the host then keeps the one it knows.

A button posts `{ "answer": <a>, "action": <the button's id> }` as JSON to `/push/answer`, with `"text"` for what the person typed:

| Status | The phone                                                    |
| ------ | ------------------------------------------------------------ |
| 200    | shows the `title` and `body` of the answer in its place      |
| 204    | removes the notification                                     |
| 410    | removes it: the answer is used, unknown or older than a week |
| other  | keeps it, so that the person can try again                   |
