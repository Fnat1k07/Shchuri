import axios from "axios";

const BASE = import.meta.env.VITE_API_URL;

const api = axios.create({
  baseURL: BASE,
});

// Автоматична передача JWT-токена
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("access");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Примусовий вихід: очищаємо токени й повідомляємо AuthContext
const forceLogout = () => {
  sessionStorage.removeItem("access");
  sessionStorage.removeItem("refresh");
  window.dispatchEvent(new Event("auth:logout"));
};

// Оновлення access-токена через refresh при відповіді 401
let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const isAuthRequest = original?.url?.includes("auth/");

    // 401 на запитах входу/реєстрації/refresh не чіпаємо
    if (error.response?.status !== 401 || !original || isAuthRequest) {
      return Promise.reject(error);
    }

    // Не було входу: нічого оновлювати й розлогінювати
    if (!sessionStorage.getItem("access")) {
      return Promise.reject(error);
    }

    const refresh = sessionStorage.getItem("refresh");

    // Немає refresh або повторний запит знову отримав 401: сесія завершена
    if (!refresh || original._retry) {
      forceLogout();
      return Promise.reject(error);
    }

    original._retry = true;

    try {
      // один спільний запит на оновлення для всіх паралельних 401
      refreshPromise ??= axios
        .post(`${BASE}auth/refresh/`, { refresh })
        .finally(() => {
          refreshPromise = null;
        });

      const { data } = await refreshPromise;

      sessionStorage.setItem("access", data.access);
      if (data.refresh) {
        sessionStorage.setItem("refresh", data.refresh);
      }

      original.headers.Authorization = `Bearer ${data.access}`;
      return api(original);
    } catch {
      forceLogout();
      return Promise.reject(error);
    }
  }
);

export default api;