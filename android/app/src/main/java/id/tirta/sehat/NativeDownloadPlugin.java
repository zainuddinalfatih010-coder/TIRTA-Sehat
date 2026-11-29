package id.tirta.sehat;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.Base64;
import android.widget.Toast;

import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

@CapacitorPlugin(name = "NativeDownload")
public class NativeDownloadPlugin extends Plugin {

    private static final String HEALTH_CHANNEL_ID = "tirta-pantau-7hari";

    @PluginMethod
    public void saveAndOpen(PluginCall call) {
        String rawFilename = call.getString("filename");
        String mimeType = call.getString("mimeType", "application/octet-stream");
        String base64Data = call.getString("base64Data");
        boolean openAfterSave = call.getBoolean("openAfterSave", true);

        if (rawFilename == null || rawFilename.trim().isEmpty() || base64Data == null || base64Data.isEmpty()) {
            call.reject("Data berkas tidak lengkap.");
            return;
        }

        String safeName = rawFilename.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        if (safeName.isEmpty()) {
            safeName = "TIRTA-berkas.pdf";
        }

        byte[] bytes;
        try {
            bytes = Base64.decode(base64Data, Base64.DEFAULT);
        } catch (IllegalArgumentException ex) {
            call.reject("Gagal membaca data berkas: " + ex.getMessage());
            return;
        }

        Context context = getContext();
        boolean savedToDownloads = false;

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentResolver resolver = context.getContentResolver();
                ContentValues values = new ContentValues();
                values.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
                values.put(MediaStore.Downloads.MIME_TYPE, mimeType);
                values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                values.put(MediaStore.Downloads.IS_PENDING, 1);

                Uri collection = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
                Uri itemUri = resolver.insert(collection, values);
                if (itemUri != null) {
                    try (OutputStream out = resolver.openOutputStream(itemUri)) {
                        if (out != null) {
                            out.write(bytes);
                            out.flush();
                            savedToDownloads = true;
                        }
                    }
                    values.clear();
                    values.put(MediaStore.Downloads.IS_PENDING, 0);
                    resolver.update(itemUri, values, null, null);
                }
            } else {
                File dir = context.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (dir != null) {
                    if (!dir.exists()) {
                        dir.mkdirs();
                    }
                    File outFile = new File(dir, safeName);
                    try (FileOutputStream fos = new FileOutputStream(outFile)) {
                        fos.write(bytes);
                        fos.flush();
                        savedToDownloads = true;
                    }
                }
            }

            File cacheFile = new File(context.getCacheDir(), safeName);
            try (FileOutputStream fos = new FileOutputStream(cacheFile)) {
                fos.write(bytes);
                fos.flush();
            }

            final String finalSafeName = safeName;
            final boolean finalSaved = savedToDownloads;

            if (openAfterSave) {
                Uri shareUri = FileProvider.getUriForFile(
                    context,
                    context.getPackageName() + ".fileprovider",
                    cacheFile
                );

                getActivity().runOnUiThread(() -> {
                    Toast.makeText(
                        context,
                        finalSaved ? "Tersimpan di Download: " + finalSafeName : "Berkas siap dibuka: " + finalSafeName,
                        Toast.LENGTH_LONG
                    ).show();

                    try {
                        Intent viewIntent = new Intent(Intent.ACTION_VIEW);
                        viewIntent.setDataAndType(shareUri, mimeType);
                        viewIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                        Intent chooser = Intent.createChooser(viewIntent, "Buka " + finalSafeName);
                        chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        context.startActivity(chooser);
                    } catch (ActivityNotFoundException ex) {
                        Intent shareIntent = new Intent(Intent.ACTION_SEND);
                        shareIntent.setType(mimeType);
                        shareIntent.putExtra(Intent.EXTRA_STREAM, shareUri);
                        shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                        Intent chooser = Intent.createChooser(shareIntent, "Simpan atau bagikan " + finalSafeName);
                        chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        context.startActivity(chooser);
                    }
                });
            }

            JSObject ret = new JSObject();
            ret.put("saved", true);
            ret.put("savedToDownloads", savedToDownloads);
            ret.put("filename", safeName);
            call.resolve(ret);
        } catch (Exception ex) {
            call.reject("Gagal menyimpan berkas: " + ex.getMessage());
        }
    }

    @PluginMethod
    public void shareText(PluginCall call) {
        String title = call.getString("title", "Ringkasan TIRTA Sehat");
        String text = call.getString("text");

        if (text == null || text.trim().isEmpty()) {
            call.reject("Teks ringkasan kosong.");
            return;
        }

        Context context = getContext();
        getActivity().runOnUiThread(() -> {
            Intent shareIntent = new Intent(Intent.ACTION_SEND);
            shareIntent.setType("text/plain");
            shareIntent.putExtra(Intent.EXTRA_SUBJECT, title);
            shareIntent.putExtra(Intent.EXTRA_TEXT, text);
            Intent chooser = Intent.createChooser(shareIntent, title);
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(chooser);
        });

        JSObject ret = new JSObject();
        ret.put("shared", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void showNotificationNow(PluginCall call) {
        int id = call.getInt("id", 7002);
        String title = call.getString("title", "TIRTA Sehat · Pengingat Hari ke-7");
        String body = call.getString("body", "Cek halaman & penampung air agar bebas jentik.");
        int delayMs = Math.max(0, call.getInt("delayMs", 1500));

        Context context = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                call.reject("Izin notifikasi HP belum diaktifkan.");
                return;
            }
        }

        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) {
            call.reject("Layanan notifikasi Android tidak tersedia.");
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                HEALTH_CHANNEL_ID,
                "Pengingat Pantau 7 Hari TIRTA",
                NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Pengingat rutin 7 hari cek bebas jentik DBD dan genangan.");
            channel.enableVibration(true);
            channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(channel);
        }

        Intent launchIntent = new Intent(context, MainActivity.class);
        launchIntent.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pendingIntent = PendingIntent.getActivity(
            context,
            id,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        int iconRes = context.getApplicationInfo().icon;
        if (iconRes == 0) {
            iconRes = android.R.drawable.ic_popup_reminder;
        }

        Notification notification = new NotificationCompat.Builder(context, HEALTH_CHANNEL_ID)
            .setSmallIcon(iconRes)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)
            .build();

        new Handler(Looper.getMainLooper()).postDelayed(() -> nm.notify(id, notification), delayMs);

        JSObject ret = new JSObject();
        ret.put("shown", true);
        call.resolve(ret);
    }
}
