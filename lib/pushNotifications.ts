import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { supabase } from "./supabase";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function unregisterCustomerPushToken(userId: string) {
  if (Platform.OS === 'web' || !userId || !Constants.isDevice) return;
  try {
    const projectId = Constants.easConfig?.projectId || Constants.expoConfig?.extra?.eas?.projectId || '63bd169f-1da9-47c4-9703-6dd626b18688';
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await supabase.from('customer_push_tokens').delete().eq('user_id', userId).eq('expo_push_token', token);
  } catch (error) { console.warn('Push token cleanup failed:', error); }
}

export async function registerCustomerPushToken(userId: string) {
  if (Platform.OS === "web" || !userId || !Constants.isDevice) return;
  const permission = await Notifications.getPermissionsAsync();
  let status = permission.status;
  if (status !== "granted") {
    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
  }
  if (status !== "granted") return;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("flash-remit-updates", {
      name: "Flash Remit updates",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  const projectId =
    Constants.easConfig?.projectId ||
    Constants.expoConfig?.extra?.eas?.projectId ||
    "63bd169f-1da9-47c4-9703-6dd626b18688";
  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  const { error } = await supabase.from("customer_push_tokens").upsert(
    { user_id: userId, expo_push_token: token, device_platform: Platform.OS, updated_at: new Date().toISOString() },
    { onConflict: "expo_push_token" }
  );
  if (error) throw error;
}
