import type { Push } from "#Push.ts";
import { quoted } from "#projects/push/quoted.ts";
import { soundResource } from "#projects/push/soundFile.ts";

function soundCases(sounds: NonNullable<Push["sounds"]>): string {
	return Object.keys(sounds)
		.map((name) => `            case ${quoted(name)}:\n                return ${quoted(soundResource(name))};\n`)
		.join("");
}

// Each kind of news has a channel of its own, where the person tunes it. Android fixes the sound and the importance of a channel when it is
// made, so a kind that changed one of them gets a new channel and loses the old one.
export function javaChannels(id: string, { channel, sounds = {} }: Push): string {
	return `package ${id};

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.media.AudioAttributes;
import android.net.Uri;

final class PushChannels {
    private PushChannels() {}

    static String forPlaceholders(Context context) {
        manager(context).createNotificationChannel(new NotificationChannel("push", ${quoted(channel)}, NotificationManager.IMPORTANCE_HIGH));
        return "push";
    }

    static String of(Context context, PushMessage message) {
        if (message.kind == null || message.label == null) {
            return forPlaceholders(context);
        }
        String sound = soundOf(message.sound == null ? "" : message.sound);
        String id = message.isQuiet() ? message.kind + "/quiet" : sound == null ? message.kind : message.kind + "/sound/" + sound;
        int importance = message.isQuiet() ? NotificationManager.IMPORTANCE_LOW : NotificationManager.IMPORTANCE_HIGH;
        NotificationChannel channel = new NotificationChannel(id, message.label, importance);
        if (sound != null && !message.isQuiet()) {
            Uri file = Uri.parse("android.resource://" + context.getPackageName() + "/raw/" + sound);
            channel.setSound(file, new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build());
        }
        for (NotificationChannel other : manager(context).getNotificationChannels()) {
            if (isOf(other.getId(), message.kind) && !id.equals(other.getId())) {
                manager(context).deleteNotificationChannel(other.getId());
            }
        }
        manager(context).createNotificationChannel(channel);
        return id;
    }

    static boolean isOf(String channel, String kind) {
        return channel.equals(kind) || channel.startsWith(kind + "/");
    }

    private static NotificationManager manager(Context context) {
        return context.getSystemService(NotificationManager.class);
    }

    // The installed app may be older than a sound that the host names, and then rings with the phone's own.
    private static String soundOf(String name) {
        switch (name) {
${soundCases(sounds)}            default:
                return null;
        }
    }
}
`;
}
