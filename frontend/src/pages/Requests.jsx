import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import ConfirmDialog from "../components/ConfirmDialog";
import {
  ErrorState,
  LoadingState,
  LoadMore,
} from "../components/StateMessages";
import usePaginatedList from "../hooks/usePaginatedList";
import { getErrorMessage } from "../utils/apiError";
import "./Requests.css";

const STATUS_LABELS = {
  pending: "Очікує підтвердження",
  approved: "Підтверджено",
  rejected: "Відхилено",
};

const FILTERS = [
  { value: "", label: "Усі" },
  { value: "pending", label: "Очікують" },
  { value: "approved", label: "Підтверджені" },
  { value: "rejected", label: "Відхилені" },
];

const formatDate = (date) => {
  if (!date) return "Не вказано";

  return new Date(date).toLocaleString("uk-UA", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

function Requests() {
  const { user } = useAuth();
  const isOwner = user?.role === "owner";

  const [statusFilter, setStatusFilter] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState("");
  // Заявка, яку збираються скасувати (відкриває вікно підтвердження)
  const [cancelTarget, setCancelTarget] = useState(null);

  // Власник бачить вхідні заявки на свої оголошення, орендар: власні
  const {
    items: requests,
    hasNext,
    loading,
    loadingMore,
    error,
    moreError,
    reload,
    loadMore,
    removeItem,
    updateItem,
  } = usePaginatedList(
    isOwner ? "viewing-requests/incoming/" : "viewing-requests/",
    statusFilter ? { status: statusFilter } : {},
    Boolean(user)
  );

  // Якщо дія не вдалась через застарілі дані (вже розглянуто, видалено), оновлюємо список
  const handleActionError = (err, fallback) => {
    console.error(fallback, err);
    setActionError(getErrorMessage(err, fallback));

    const status = err.response?.status;
    if (status === 400 || status === 404) reload({ silent: true });
  };

  const handleDecision = async (requestId, decision) => {
    try {
      setBusyId(requestId);
      setActionError("");

      await api.post(`viewing-requests/${requestId}/${decision}/`);

      const newStatus = decision === "approve" ? "approved" : "rejected";

      // У відфільтрованому списку заявка з новим статусом більше не підходить
      if (statusFilter && statusFilter !== newStatus) {
        removeItem(requestId);
      } else {
        updateItem(requestId, { status: newStatus });
      }
    } catch (err) {
      handleActionError(err, "Не вдалося опрацювати заявку.");
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (requestId) => {
    try {
      setBusyId(requestId);
      setActionError("");

      await api.delete(`viewing-requests/${requestId}/`);
      removeItem(requestId);
    } catch (err) {
      handleActionError(err, "Не вдалося скасувати заявку.");
    } finally {
      setBusyId(null);
      setCancelTarget(null);
    }
  };

  const changeFilter = (value) => {
    setStatusFilter(value);
    setActionError("");
  };

  const renderRequest = (item) => {
    const isBusy = busyId === item.id;
    const listing = item.listing;

    return (
      <div className="request-card" key={item.id}>
        <div className="request-card-header">
          <h2>
            {listing?.id ? (
              <Link to={`/listings/${listing.id}`}>{listing.title}</Link>
            ) : (
              "Оголошення"
            )}
          </h2>

          <span className={`request-status ${item.status}`}>
            {STATUS_LABELS[item.status] || item.status}
          </span>
        </div>

        <div className="request-info">
          <p>
            <strong>Адреса:</strong>{" "}
            {[listing?.city, listing?.district, listing?.address]
              .filter(Boolean)
              .join(", ") || "Не вказано"}
          </p>

          {isOwner && (
            <>
              <p>
                <strong>Заявник:</strong>{" "}
                {item.tenant?.name || "Не вказано"}
              </p>

              <p>
                <strong>Телефон:</strong>{" "}
                {item.tenant?.phone ? (
                  <a href={`tel:${item.tenant.phone}`}>
                    {item.tenant.phone}
                  </a>
                ) : (
                  "Не вказано"
                )}
              </p>
            </>
          )}

          <p>
            <strong>Бажана дата перегляду:</strong>{" "}
            {formatDate(item.preferred_datetime)}
          </p>

          <p>
            <strong>Подано:</strong> {formatDate(item.created_at)}
          </p>

          <p>
            <strong>Повідомлення:</strong>{" "}
            {item.message || "Без повідомлення"}
          </p>
        </div>

        {item.status === "pending" && (
          <div className="request-actions">
            {isOwner ? (
              <>
                <button
                  type="button"
                  className="request-approve"
                  disabled={isBusy}
                  onClick={() => handleDecision(item.id, "approve")}
                >
                  {isBusy ? "Обробка..." : "Підтвердити"}
                </button>

                <button
                  type="button"
                  className="request-reject"
                  disabled={isBusy}
                  onClick={() => handleDecision(item.id, "reject")}
                >
                  Відхилити
                </button>
              </>
            ) : (
              <button
                type="button"
                className="request-cancel"
                disabled={isBusy}
                onClick={() => setCancelTarget(item)}
              >
                {isBusy ? "Скасування..." : "Скасувати заявку"}
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderContent = () => {
    if (loading) {
      return <LoadingState text="Завантаження заявок..." />;
    }

    if (error) {
      return <ErrorState message={error} onRetry={reload} />;
    }

    if (requests.length === 0) {
      return (
        <div className="requests-empty">
          <div className="requests-empty-icon">📋</div>

          <h2>
            {statusFilter ? "Заявок з таким статусом немає" : "Поки що заявок немає"}
          </h2>

          <p>
            {statusFilter
              ? "Спробуй обрати інший фільтр."
              : isOwner
              ? "Коли користувачі подаватимуть заявки на твої оголошення, вони з'являться тут."
              : "Подай заявку на перегляд зі сторінки будь-якого оголошення, і вона з'явиться тут."}
          </p>

          {!statusFilter && !isOwner && (
            <Link to="/search" className="requests-search-link">
              Знайти житло
            </Link>
          )}
        </div>
      );
    }

    return (
      <>
        <div className="requests-list">{requests.map(renderRequest)}</div>

        {hasNext && (
          <LoadMore
            loading={loadingMore}
            error={moreError}
            onClick={loadMore}
          />
        )}
      </>
    );
  };

  return (
    <div className="requests-page">
      <div className="requests-heading">
        <h1>{isOwner ? "Вхідні заявки" : "Мої заявки"}</h1>

        <p>
          {isOwner
            ? "Заявки користувачів на перегляд твоїх оголошень"
            : "Переглядай статус своїх заявок на перегляд житла"}
        </p>
      </div>

      <div className="requests-filters" role="tablist">
        {FILTERS.map((filter) => (
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === filter.value}
            key={filter.value || "all"}
            className={
              statusFilter === filter.value
                ? "requests-filter active"
                : "requests-filter"
            }
            onClick={() => changeFilter(filter.value)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {actionError && (
        <div className="requests-error" role="alert">
          {actionError}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        danger
        title="Скасувати заявку?"
        message={
          cancelTarget?.listing?.title
            ? `Заявку на перегляд «${cancelTarget.listing.title}» буде скасовано. Цю дію не можна відмінити.`
            : "Заявку буде скасовано. Цю дію не можна відмінити."
        }
        confirmLabel={busyId === cancelTarget?.id ? "Скасування..." : "Так, скасувати"}
        cancelLabel="Залишити"
        loading={Boolean(cancelTarget) && busyId === cancelTarget.id}
        onConfirm={() => handleCancel(cancelTarget.id)}
        onCancel={() => setCancelTarget(null)}
      />

      {renderContent()}
    </div>
  );
}

export default Requests;
