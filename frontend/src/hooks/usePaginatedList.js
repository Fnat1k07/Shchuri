import { useCallback, useEffect, useRef, useState } from "react";
import api from "../api/axios";
import { getErrorMessage } from "../utils/apiError";

// Підтримуємо і пагіновану відповідь DRF ({ count, next, results }), і простий масив.
function normalize(data) {
  if (Array.isArray(data)) {
    return { results: data, count: data.length, hasNext: false };
  }

  const results = data?.results ?? [];

  return {
    results,
    count: data?.count ?? results.length,
    hasNext: Boolean(data?.next),
  };
}

function mergeById(current, incoming) {
  const seen = new Set(current.map((item) => item.id));
  return [...current, ...incoming.filter((item) => !seen.has(item.id))];
}

/**
 * Завантаження сторінкового списку з API: loading / error / "показати ще".
 *
 * Якщо елементи видаляли локально, зсуваються межі сторінок на сервері.
 * Тоді "показати ще" перезавантажує список з першої сторінки, щоб нічого не пропустити.
 */
export default function usePaginatedList(
  endpoint,
  params = {},
  enabled = true
) {
  const paramsKey = JSON.stringify(params);

  const requestKey = `${endpoint}|${paramsKey}`;

  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loadedKey, setLoadedKey] = useState(null);
  const [retrying, setRetrying] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [moreError, setMoreError] = useState("");

  const latestRequest = useRef(0);
  const offsetsShifted = useRef(false);

  // Поки для поточних endpoint/фільтрів ще не було відповіді, вважаємо, що йде завантаження
  const loading = enabled && (loadedKey !== requestKey || retrying);

  // Повторне завантаження: з індикатором або тихо (оновити дані після помилки дії)
  const reload = useCallback(({ silent = false } = {}) => {
    if (!silent) setRetrying(true);
    setReloadToken((token) => token + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;

    const requestId = ++latestRequest.current;
    const query = JSON.parse(paramsKey);

    const fetchFirstPage = async () => {
      try {
        const response = await api.get(endpoint, {
          params: { ...query, page: 1 },
        });

        if (requestId !== latestRequest.current) return;

        const data = normalize(response.data);
        setItems(data.results);
        setCount(data.count);
        setHasNext(data.hasNext);
        setPage(1);
        setError("");
        setMoreError("");
        setLoadingMore(false);
        offsetsShifted.current = false;
      } catch (err) {
        if (requestId !== latestRequest.current) return;

        console.error(`Помилка завантаження ${endpoint}:`, err);
        setItems([]);
        setError(getErrorMessage(err, "Не вдалося завантажити дані."));
        setLoadingMore(false);
      } finally {
        if (requestId === latestRequest.current) {
          setLoadedKey(requestKey);
          setRetrying(false);
        }
      }
    };

    fetchFirstPage();

    // змінилися endpoint/фільтри або сторінку закрито: відповідь старого запиту ігноруємо
    return () => {
      latestRequest.current += 1;
    };
  }, [enabled, endpoint, paramsKey, requestKey, reloadToken]);

  const loadMore = async () => {
    if (loadingMore || !hasNext) return;

    const requestId = latestRequest.current;
    const query = JSON.parse(paramsKey);
    const targetPage = page + 1;
    const rebuild = offsetsShifted.current;

    setLoadingMore(true);
    setMoreError("");

    try {
      let loaded = [];
      let last = null;
      let reachedEnd = false;

      for (let p = rebuild ? 1 : targetPage; p <= targetPage; p += 1) {
        try {
          const response = await api.get(endpoint, {
            params: { ...query, page: p },
          });
          last = normalize(response.data);
          loaded = loaded.concat(last.results);
        } catch (err) {
          // після локальних видалень остання сторінка могла зникнути
          if (err.response?.status === 404 && p === targetPage) {
            reachedEnd = true;
            break;
          }
          throw err;
        }
      }

      if (requestId !== latestRequest.current) return;

      setItems((current) =>
        rebuild ? loaded : mergeById(current, loaded)
      );

      if (last) setCount(last.count);
      setHasNext(reachedEnd ? false : Boolean(last?.hasNext));
      if (!reachedEnd) setPage(targetPage);
      offsetsShifted.current = false;
    } catch (err) {
      if (requestId !== latestRequest.current) return;

      console.error(`Помилка догрузки ${endpoint}:`, err);
      setMoreError(getErrorMessage(err, "Не вдалося завантажити ще."));
    } finally {
      if (requestId === latestRequest.current) setLoadingMore(false);
    }
  };

  const removeItem = (id) => {
    setItems((current) => current.filter((item) => item.id !== id));
    setCount((current) => Math.max(0, current - 1));
    offsetsShifted.current = true;
  };

  const updateItem = (id, patch) => {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  return {
    items,
    count,
    hasNext,
    loading,
    loadingMore,
    error,
    moreError,
    reload,
    loadMore,
    removeItem,
    updateItem,
  };
}
