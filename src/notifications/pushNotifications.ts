import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const ANDROID_CHANNEL_ID = "default";

export async function getExpoPushToken(): Promise<string | null> {
  if (Platform.OS === "web") return null;

  if (Platform.OS === "android") {
    try {
      const existingChannel = await Notifications.getNotificationChannelAsync(ANDROID_CHANNEL_ID);
      if (!existingChannel) {
        await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
          name: "General notifications",
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: "#166534",
        });
      }
    } catch {
      try {
        await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
          name: "General notifications",
          importance: Notifications.AndroidImportance.DEFAULT,
        });
      } catch (channelErr) {
        // Non-fatal: Android creates a fallback channel when a notification arrives
        console.warn("Could not configure Android notification channel", channelErr);
      }
    }
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  const finalStatus =
    existingStatus === "granted"
      ? existingStatus
      : (await Notifications.requestPermissionsAsync()).status;

  if (finalStatus !== "granted") return null;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    console.warn("Expo project ID is missing; push token was not registered.");
    return null;
  }

  return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
}

export const notificationPlatform = Platform.OS === "ios" || Platform.OS === "android" ? Platform.OS : undefined;

export function registerNotificationListeners(
  onReceive?: (notification: Notifications.Notification) => void,
  onRespond?: (response: Notifications.NotificationResponse) => void,
) {
  const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
    onReceive?.(notification);
  });
  const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
    onRespond?.(response);
  });

  return () => {
    receivedSub.remove();
    responseSub.remove();
  };
}
