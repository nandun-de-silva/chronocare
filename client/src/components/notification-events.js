// Sent on window when notifications were marked as read, so the top bar's unread count
// is asked for again straight away (CC-53).
export const NOTIFICATIONS_CHANGED = 'chronocare:notifications-changed';

export function notificationsChanged() {
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
}
