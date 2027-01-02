// A notification stands under the tag of its message, so a repeated delivery replaces it.
export function javaNotices(id: string): string {
	return `package ${id};

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.graphics.Bitmap;
import android.service.notification.StatusBarNotification;
import androidx.core.app.NotificationCompat;
import androidx.core.app.RemoteInput;
import org.json.JSONException;

final class PushNotices {
    private PushNotices() {}

    private static NotificationManager manager(Context context) {
        return context.getSystemService(NotificationManager.class);
    }

    // Google keeps no order, so what stands under the same key may be the newer one.
    static void show(Context context, PushMessage message) {
        for (StatusBarNotification shown : manager(context).getActiveNotifications()) {
            if (message.key != null && isOf(shown, message.kind, message.key) && !message.id.equals(shown.getTag())) {
                if (PushStanding.sentAt(shown.getNotification()) > message.sentAt) {
                    return;
                }
                remove(context, shown.getTag());
            }
        }
        draw(context, message.id, whole(context, message));
        PushStanding.keepApart(context, message, notice(context, message, message.title, message.body));
    }

    static void addPicture(Context context, PushMessage message, Bitmap picture) {
        if (isShown(context, message)) {
            NotificationCompat.BigPictureStyle style = new NotificationCompat.BigPictureStyle().bigPicture(picture).bigLargeIcon((Bitmap) null);
            NotificationCompat.Builder notice = whole(context, message).setStyle(style);
            draw(context, message.id, message.look == null ? notice.setLargeIcon(picture) : notice);
        }
    }

    // Android waits for an answer to a reply until the notification is drawn again.
    static void showAgain(Context context, PushMessage message) {
        if (isShown(context, message)) {
            show(context, message);
        }
    }

    private static NotificationCompat.Builder whole(Context context, PushMessage message) {
        NotificationCompat.Builder notice = notice(context, message, message.title, message.body)
            .setOnlyAlertOnce(true);
        if (message.staysUntil > 0) {
            PushStanding.stay(notice, message);
        }
        for (int index = 0; index < message.buttons.size(); index += 1) {
            addButton(context, notice, message, index);
        }
        return notice;
    }

    static void showPlaceholder(Context context, String tag, String title, String body) {
        draw(context, tag, notice(context, PushChannels.forPlaceholders(context), title, body, PushRoute.ofPlaceholder(context, tag)));
    }

    // Shows what the host answered in place of the message, without a sound and without buttons, because the answer is given.
    static void replace(Context context, PushMessage message, String title, String body) {
        if (isShown(context, message)) {
            PushStanding.forget(context, message.id);
            draw(context, message.id, notice(context, message, title, body).setSilent(true));
        }
    }

    static void remove(Context context, String tag) {
        manager(context).cancel(tag, 0);
        PushStanding.forget(context, tag);
    }

    // The channel says which notifications are of the kind. Google keeps no order, so what was
    // sent after the withdrawal stands.
    static void withdraw(Context context, String kind, String key, long until) {
        for (StatusBarNotification shown : manager(context).getActiveNotifications()) {
            if (isOf(shown, kind, key) && PushStanding.sentAt(shown.getNotification()) <= until) {
                remove(context, shown.getTag());
            }
        }
    }

    static void change(Context context, PushMessage message) throws JSONException {
        for (StatusBarNotification shown : manager(context).getActiveNotifications()) {
            Notification old = shown.getNotification();
            long endsAt = PushStanding.endsAt(old);
            if (endsAt > 0 && isOf(shown, message.kind, message.key) && PushStanding.sentAt(old) < message.sentAt) {
                draw(context, shown.getTag(), whole(context, message.inPlaceOf(shown.getTag(), endsAt)).setSilent(true));
            }
        }
    }

    // Without a key it is every one of the kind.
    private static boolean isOf(StatusBarNotification shown, String kind, String key) {
        Notification notification = shown.getNotification();
        return PushChannels.isOf(notification.getChannelId(), kind) && (key == null || key.equals(PushStanding.keyOf(notification)));
    }

    // A person may have swiped it away.
    private static boolean isShown(Context context, PushMessage message) {
        for (StatusBarNotification shown : manager(context).getActiveNotifications()) {
            if (message.id.equals(shown.getTag())) {
                return true;
            }
        }
        return false;
    }

    private static NotificationCompat.Builder notice(Context context, PushMessage message, String title, String body) {
        NotificationCompat.Builder notice = notice(context, PushChannels.of(context, message), title, body, PushRoute.of(context, message));
        notice.setSubText(message.from);
        PushLooks.dress(context, notice, message);
        // Do Not Disturb lets reminders through where the person allows it.
        return message.isUrgent() ? notice.setWhen(message.sentAt).setCategory(NotificationCompat.CATEGORY_REMINDER) : notice.setWhen(message.sentAt);
    }

    private static NotificationCompat.Builder notice(Context context, String channel, String title, String body, PendingIntent opens) {
        return new NotificationCompat.Builder(context, channel)
            .setAutoCancel(true)
            .setContentIntent(opens)
            .setContentText(body)
            .setContentTitle(title)
            .setSmallIcon(R.drawable.push_mark)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body));
    }

    private static void draw(Context context, String tag, NotificationCompat.Builder notice) {
        manager(context).notify(tag, 0, notice.build());
    }

    private static void addButton(Context context, NotificationCompat.Builder notice, PushMessage message, int index) {
        PushMessage.Button button = message.buttons.get(index);
        PendingIntent pressed = button.opens == null
            ? PushAnswer.by(context, message, index, button.reply != null)
            : PushRoute.to(context, message, button.opens);
        NotificationCompat.Action.Builder action = new NotificationCompat.Action.Builder(0, button.title, pressed);
        if (button.reply != null) {
            action.addRemoteInput(new RemoteInput.Builder(PushAnswer.TEXT).setLabel(button.reply).build());
        }
        notice.addAction(action.build());
    }
}
`;
}
