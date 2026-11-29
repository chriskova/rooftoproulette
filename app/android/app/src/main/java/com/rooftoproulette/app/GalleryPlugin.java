package com.rooftoproulette.app;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Saves clips and photos into the phone's shared Movies / Pictures folders ("Rooftop Roulette" album),
 * the same place a camera app saves to. Files there belong to the phone, not the app, so they stay
 * when the app is deleted or reinstalled.
 *
 * (The old way, the community Media plugin, saved into Android/media/<app>, a folder Android treats as
 * part of the app and wipes on uninstall. rescue() moves anything still sitting there into the real album.)
 */
@CapacitorPlugin(
    name = "Gallery",
    permissions = {
        // Only needed on Android 9 and older; from Android 10 the app can add to the shared folders without asking.
        @Permission(strings = { Manifest.permission.WRITE_EXTERNAL_STORAGE }, alias = "storage")
    }
)
public class GalleryPlugin extends Plugin {

    static final String ALBUM = "Rooftop Roulette";
    // Copies run on their own thread: Capacitor runs every plugin on one shared thread, so a long copy here
    // would otherwise hold up the camera, share sheet and file writes until it finished.
    private final ExecutorService io = Executors.newSingleThreadExecutor();

    private boolean needsPermission() {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.Q && getPermissionState("storage") != PermissionState.GRANTED;
    }

    @PluginMethod
    public void save(PluginCall call) {
        if (needsPermission()) { requestPermissionForAlias("storage", call, "afterPermission"); return; }
        doSave(call);
    }

    @PermissionCallback
    private void afterPermission(PluginCall call) {
        if (needsPermission()) { call.reject("Storage permission denied", "PERMISSION"); return; }
        doSave(call);
    }

    private void doSave(PluginCall call) { io.execute(() -> saveNow(call)); }

    private void saveNow(PluginCall call) {
        String path = call.getString("path");
        String name = call.getString("name");
        boolean video = !"photo".equals(call.getString("kind", "video"));
        if (path == null || name == null) { call.reject("path and name are required"); return; }
        File src = new File(Uri.parse(path).getPath());
        if (!src.exists()) { call.reject("File not found: " + src); return; }
        try {
            String where = put(src, name, video);
            JSObject r = new JSObject();
            r.put("where", where);
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Couldn't save to the gallery: " + e.getMessage());
        }
    }

    /** Copies one file into the shared album. Returns where it went. */
    private String put(File src, String name, boolean video) throws Exception {
        String mime = mimeOf(name, video);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ContentResolver cr = getContext().getContentResolver();
            Uri coll = video
                ? MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
                : MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
            String rel = (video ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_PICTURES) + "/" + ALBUM;
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, rel);
            v.put(MediaStore.MediaColumns.DATE_TAKEN, src.lastModified());
            v.put(MediaStore.MediaColumns.IS_PENDING, 1);
            Uri item = cr.insert(coll, v);
            if (item == null) throw new Exception("MediaStore refused the file");
            try (InputStream in = new FileInputStream(src); OutputStream out = cr.openOutputStream(item)) {
                if (out == null) throw new Exception("Couldn't open the gallery file");
                copy(in, out);
            } catch (Exception e) {
                cr.delete(item, null, null);
                throw e;
            }
            ContentValues done = new ContentValues();
            done.put(MediaStore.MediaColumns.IS_PENDING, 0);
            cr.update(item, done, null, null);
            return rel + "/" + name;
        } else {
            File dir = new File(Environment.getExternalStoragePublicDirectory(
                video ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_PICTURES), ALBUM);
            if (!dir.exists() && !dir.mkdirs()) throw new Exception("Couldn't create the album folder");
            File dst = new File(dir, name);
            try (InputStream in = new FileInputStream(src); OutputStream out = new FileOutputStream(dst)) { copy(in, out); }
            MediaScannerConnection.scanFile(getContext(), new String[] { dst.getAbsolutePath() }, new String[] { mime }, null);
            return dst.getAbsolutePath();
        }
    }

    /**
     * Moves anything the old Media plugin left in Android/media/<app>/Rooftop Roulette into the real album,
     * so clips filmed on this install survive the next uninstall. Each file is only removed from the old
     * folder after its copy has been saved.
     */
    @PluginMethod
    public void rescue(PluginCall call) {
        if (needsPermission()) { requestPermissionForAlias("storage", call, "afterRescuePermission"); return; }
        doRescue(call);
    }

    @PermissionCallback
    private void afterRescuePermission(PluginCall call) {
        if (needsPermission()) { call.reject("Storage permission denied", "PERMISSION"); return; }
        doRescue(call);
    }

    private void doRescue(PluginCall call) { io.execute(() -> rescueNow(call)); }

    private void rescueNow(PluginCall call) {
        int moved = 0, failed = 0;
        File[] roots = getContext().getExternalMediaDirs();
        for (File root : roots) {
            if (root == null) continue;
            File old = new File(root, ALBUM);
            File[] files = old.listFiles();
            if (files == null) continue;
            for (File f : files) {
                if (!f.isFile()) continue;
                String n = f.getName().toLowerCase();
                boolean video = n.endsWith(".mp4") || n.endsWith(".webm");
                boolean photo = n.endsWith(".jpg") || n.endsWith(".jpeg") || n.endsWith(".png");
                if (!video && !photo) continue;
                try {
                    put(f, f.getName(), video);
                    if (f.delete()) MediaScannerConnection.scanFile(getContext(), new String[] { f.getAbsolutePath() }, null, null);
                    moved++;
                } catch (Exception e) {
                    failed++;
                }
            }
        }
        JSObject r = new JSObject();
        r.put("moved", moved);
        r.put("failed", failed);
        call.resolve(r);
    }

    private static String mimeOf(String name, boolean video) {
        String n = name.toLowerCase();
        if (n.endsWith(".webm")) return "video/webm";
        if (n.endsWith(".mp4")) return "video/mp4";
        if (n.endsWith(".png")) return "image/png";
        return video ? "video/mp4" : "image/jpeg";
    }

    private static void copy(InputStream in, OutputStream out) throws Exception {
        byte[] buf = new byte[1 << 16];
        int r;
        while ((r = in.read(buf)) > 0) out.write(buf, 0, r);
        out.flush();
    }
}
