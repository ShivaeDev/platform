// Capacitor opens the camera only for a file input with `capture`, and then offers no photos that exist. A photo field of the page wants
// both, as a browser offers them, so the phone's own chooser shows the camera beside the apps that hold photos.
//
// The phone's camera app needs no permission from an app, unless the app declares the camera's permission, as one that reads barcodes does.
export function photoChooser(id: string): string {
	return `package ${id};

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.provider.MediaStore;
import android.webkit.ValueCallback;
import android.webkit.WebView;
import androidx.activity.result.ActivityResult;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.content.FileProvider;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebChromeClient;
import com.getcapacitor.Logger;
import com.getcapacitor.util.PermissionHelper;
import java.io.File;
import java.io.IOException;
import java.util.Arrays;

class PhotoChooser extends BridgeWebChromeClient {
    private final Activity activity;
    private final File folder;
    private final ActivityResultLauncher<String> askForCamera;
    private final ActivityResultLauncher<Intent> choose;

    private ValueCallback<Uri[]> page;
    private Intent photos;
    private File taken;
    private Uri place;

    PhotoChooser(Bridge bridge) {
        super(bridge);
        activity = bridge.getActivity();
        folder = new File(activity.getCacheDir(), "taken");
        askForCamera = bridge.registerForActivityResult(new ActivityResultContracts.RequestPermission(), this::open);
        choose = bridge.registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), this::answer);
        deleteTaken();
    }

    @Override
    public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams asked) {
        if (asked.isCaptureEnabled() || !Arrays.equals(asked.getAcceptTypes(), new String[] { "image/*" })) {
            return super.onShowFileChooser(view, callback, asked);
        }
        page = callback;
        photos = asked.createIntent();
        photos.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, asked.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
        String camera = Manifest.permission.CAMERA;
        if (PermissionHelper.hasDefinedPermission(activity, camera) && !PermissionHelper.hasPermissions(activity, new String[] { camera })) {
            askForCamera.launch(camera);
        } else {
            open(true);
        }
        return true;
    }

    private void open(boolean withCamera) {
        // Android ended the app while it asked, so the page that wanted a photo is gone.
        if (page == null) {
            return;
        }
        Intent chooser = Intent.createChooser(photos, null);
        taken = null;
        if (withCamera && activity.getPackageManager().hasSystemFeature("android.hardware.camera.any")) {
            try {
                chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[] { camera() });
            } catch (IOException cause) {
                Logger.error("The chooser has no camera, because there is no room for a photo", cause);
            }
        }
        choose.launch(chooser);
    }

    private Intent camera() throws IOException {
        folder.mkdirs();
        taken = File.createTempFile("photo", ".jpg", folder);
        place = FileProvider.getUriForFile(activity, activity.getPackageName() + ".fileprovider", taken);
        Intent camera = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, place);
        camera.setClipData(ClipData.newRawUri(null, place));
        return camera.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
    }

    private void answer(ActivityResult result) {
        if (page != null) {
            page.onReceiveValue(result.getResultCode() == Activity.RESULT_OK ? chosen(result.getData()) : null);
            page = null;
        }
    }

    private Uri[] chosen(Intent data) {
        if (taken != null && taken.length() > 0) {
            return new Uri[] { place };
        }
        ClipData several = data == null ? null : data.getClipData();
        if (several == null) {
            return FileChooserParams.parseResult(Activity.RESULT_OK, data);
        }
        Uri[] uris = new Uri[several.getItemCount()];
        for (int index = 0; index < uris.length; index++) {
            uris[index] = several.getItemAt(index).getUri();
        }
        return uris;
    }

    // The page that took these is gone, and a phone deletes them by itself only when it runs out of room.
    private void deleteTaken() {
        File[] files = folder.listFiles();
        if (files != null) {
            for (File file : files) {
                file.delete();
            }
        }
    }
}
`;
}
