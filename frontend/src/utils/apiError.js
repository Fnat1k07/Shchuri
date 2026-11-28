// Перетворює помилку axios на зрозуміле повідомлення українською.
// DRF-повідомлення беремо лише якщо вони українські (власні тексти бекенду),
// англійські дефолти ("Not found.", "Invalid page.") замінюємо своїми.

const hasCyrillic = (text) => /[а-яіїєґ]/i.test(text);

function collectMessages(data) {
  if (!data) return [];
  if (typeof data === "string") return [data];
  if (Array.isArray(data)) return data.flatMap(collectMessages);
  if (typeof data === "object") {
    return Object.values(data).flatMap(collectMessages);
  }
  return [];
}

export function getErrorMessage(
  error,
  fallback = "Сталася помилка. Спробуйте ще раз."
) {
  if (!error?.response) {
    return error?.request
      ? "Немає з'єднання з сервером. Перевірте інтернет і спробуйте ще раз."
      : fallback;
  }

  const { status, data } = error.response;

  if (status === 401) {
    return "Сесія завершилась. Увійдіть в акаунт ще раз.";
  }

  if (status >= 500) {
    return "Помилка на сервері. Спробуйте трохи пізніше.";
  }

  const backendMessage = collectMessages(data).find(hasCyrillic);
  if (backendMessage) return backendMessage;

  if (status === 403) return "У вас немає доступу до цієї дії.";
  if (status === 404) return "Дані не знайдено. Можливо, їх уже видалено.";

  return fallback;
}
