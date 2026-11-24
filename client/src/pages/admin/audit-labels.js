// "LOGIN_FAILED" -> "Login failed" (CC-57).
export function actionLabel(action) {
  const text = action.replace(/[_:]+/g, ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}
