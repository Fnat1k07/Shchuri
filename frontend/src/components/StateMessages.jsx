import { Link } from "react-router-dom";
import "./StateMessages.css";

export function LoadingState({ text = "Завантаження..." }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <div className="state-spinner" />
      <p>{text}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state-box state-box-error" role="alert">
      <div className="state-icon">⚠</div>
      <p>{message}</p>

      {onRetry && (
        <button type="button" className="state-button" onClick={onRetry}>
          Спробувати ще раз
        </button>
      )}
    </div>
  );
}

export function LoadMore({ loading, error, onClick }) {
  return (
    <div className="load-more">
      {error && (
        <p className="load-more-error" role="alert">
          {error}
        </p>
      )}

      <button
        type="button"
        className="state-button"
        onClick={onClick}
        disabled={loading}
      >
        {loading ? "Завантаження..." : error ? "Повторити" : "Показати ще"}
      </button>
    </div>
  );
}

export function EmptyState({
  icon = "📭",
  title,
  text,
  actionLabel,
  actionTo,
  onAction,
}) {
  return (
    <div className="state-box state-box-empty">
      <div className="state-icon" aria-hidden="true">
        {icon}
      </div>
      <h2>{title}</h2>
      {text && <p>{text}</p>}

      {actionTo && (
        <Link to={actionTo} className="state-button state-link">
          {actionLabel}
        </Link>
      )}

      {!actionTo && onAction && (
        <button type="button" className="state-button" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
