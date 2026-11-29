import { Capacitor, registerPlugin } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";

const HEALTH_CHANNEL_ID = "tirta-pantau-7hari";
const WEEKLY_REMINDER_ID = 7001;
const DEMO_REMINDER_ID = 7002;
const CONFIRM_REMINDER_ID = 7003;

interface NativeDownloadBridge {
  showNotificationNow(options: {
    id?: number;
    title: string;
    body: string;
    delayMs?: number;
  }): Promise<{ shown: boolean }>;
  shareText(options: {
    title?: string;
    text: string;
  }): Promise<{ shared: boolean }>;
}

const NativeDownload = registerPlugin<NativeDownloadBridge>("NativeDownload");

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform();
}

async function ensureNotificationPermission(): Promise<boolean> {
  const current = await LocalNotifications.checkPermissions();
  if (current.display === "granted") return true;
  const requested = await LocalNotifications.requestPermissions();
  return requested.display === "granted";
}

async function ensureHighPriorityChannel(): Promise<void> {
  try {
    await LocalNotifications.createChannel({
      id: HEALTH_CHANNEL_ID,
      name: "Pengingat Pantau 7 Hari TIRTA",
      description: "Pengingat rutin 7 hari cek bebas jentik DBD dan genangan.",
      importance: 5,
      visibility: 1,
      vibration: true,
    });
  } catch {
    // Channel creation can safely be ignored on non-Android platforms
  }
}

export async function shareNativeText(title: string, text: string): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  try {
    await NativeDownload.shareText({ title, text });
    return true;
  } catch {
    return false;
  }
}

export async function scheduleWeeklyNativeReminder(
  projectName: string,
  prompt: string,
): Promise<{ ok: boolean; mode: "native" | "web"; message: string }> {
  if (!isNativeAndroid()) {
    return {
      ok: false,
      mode: "web",
      message: "Pengingat otomatis 7 hari aktif pada aplikasi Android (APK).",
    };
  }
  try {
    const granted = await ensureNotificationPermission();
    if (!granted) {
      return {
        ok: false,
        mode: "native",
        message: "Izin notifikasi HP belum diaktifkan di Pengaturan.",
      };
    }

    await ensureHighPriorityChannel();

    let allowWhileIdle = false;
    try {
      const exactStatus = await LocalNotifications.checkExactNotificationSetting();
      allowWhileIdle = exactStatus.exact_alarm === "granted";
    } catch {
      allowWhileIdle = false;
    }

    await LocalNotifications.cancel({ notifications: [{ id: WEEKLY_REMINDER_ID }] });
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await LocalNotifications.schedule({
      notifications: [
        {
          id: WEEKLY_REMINDER_ID,
          channelId: HEALTH_CHANNEL_ID,
          title: "TIRTA Sehat · Cek 7 Hari Bebas Jentik",
          body: `${projectName}: ${prompt}`,
          schedule: allowWhileIdle
            ? { at: nextWeek, repeats: true, every: "week", allowWhileIdle: true }
            : { at: nextWeek, repeats: true, every: "week" },
        },
      ],
    });

    try {
      await NativeDownload.showNotificationNow({
        id: CONFIRM_REMINDER_ID,
        title: "TIRTA Sehat · Pengingat 7 Hari Aktif",
        body: `Cek rutin ${projectName} dijadwalkan setiap 7 hari.`,
        delayMs: 300,
      });
    } catch {
      // Best-effort confirmation toast/banner
    }

    return {
      ok: true,
      mode: "native",
      message: "Pengingat 7 hari aktif di HP (notifikasi konfirmasi dikirim).",
    };
  } catch (err) {
    return {
      ok: false,
      mode: "native",
      message: err instanceof Error ? err.message : "Gagal mengaktifkan pengingat notifikasi.",
    };
  }
}

export async function triggerDemoNativeNotification(
  projectName: string,
  prompt: string,
): Promise<{ ok: boolean; message: string }> {
  if (isNativeAndroid()) {
    try {
      const granted = await ensureNotificationPermission();
      if (!granted) {
        return {
          ok: false,
          message: "Izin notifikasi HP belum diaktifkan di Pengaturan.",
        };
      }
      await ensureHighPriorityChannel();
      await NativeDownload.showNotificationNow({
        id: DEMO_REMINDER_ID,
        title: "TIRTA Sehat · Pengingat Hari ke-7",
        body: `${projectName}: ${prompt}`,
        delayMs: 1500,
      });
      return {
        ok: true,
        message: "Notifikasi demo akan muncul di status bar HP dalam 1,5 detik.",
      };
    } catch {
      return {
        ok: false,
        message: "Izin notifikasi HP belum diaktifkan di Pengaturan.",
      };
    }
  }
  if (
    typeof window !== "undefined" &&
    "Notification" in window &&
    window.Notification.permission === "granted"
  ) {
    new window.Notification(`TIRTA Sehat · Pengingat Hari ke-7 (${projectName})`, { body: prompt });
    return { ok: true, message: "Notifikasi demo dikirim di browser." };
  }
  return {
    ok: false,
    message: "Banner simulasi ditampilkan di atas (notifikasi status bar aktif di APK Android).",
  };
}
