import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../utils/apiError";
import "./ViewingRequestForm.css";

const MAX_MESSAGE_LENGTH = 1000;

// Значення для <input type="datetime-local"> у локальному часі
const toLocalInputValue = (date) => {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

function ViewingRequestForm({ listing }) {
  const { user } = useAuth();

  const [preferredDatetime, setPreferredDatetime] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Заявки подають лише орендарі, для решти блок не показуємо
  if (user?.role !== "tenant") return null;

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    if (
      preferredDatetime &&
      new Date(preferredDatetime).getTime() <= Date.now()
    ) {
      setError("Дата перегляду має бути в майбутньому.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess(false);

    try {
      const payload = {
        listing_id: listing.id,
        message: message.trim(),
      };

      if (preferredDatetime) {
        payload.preferred_datetime = new Date(
          preferredDatetime
        ).toISOString();
      }

      await api.post("viewing-requests/", payload);

      setSuccess(true);
      setPreferredDatetime("");
      setMessage("");
    } catch (err) {
      console.error("Помилка створення заявки:", err);
      setError(
        getErrorMessage(err, "Не вдалося надіслати заявку. Спробуйте ще раз.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="viewing-request">
      <h2>Заявка на перегляд</h2>

      {success && (
        <div className="viewing-request-success" role="status">
          Заявку надіслано. Статус можна відстежувати на сторінці{" "}
          <Link to="/requests">«Заявки»</Link>.
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <label htmlFor="viewing-datetime">Бажана дата і час</label>
        <input
          id="viewing-datetime"
          type="datetime-local"
          value={preferredDatetime}
          min={toLocalInputValue(new Date())}
          onChange={(event) => setPreferredDatetime(event.target.value)}
        />

        <label htmlFor="viewing-message">Повідомлення власнику</label>
        <textarea
          id="viewing-message"
          rows={4}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder="Наприклад, зручний час або питання щодо житла"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
        />

        {error && (
          <div className="viewing-request-error" role="alert">
            {error}
          </div>
        )}

        <button type="submit" disabled={submitting}>
          {submitting ? "Надсилання..." : "Надіслати заявку"}
        </button>
      </form>
    </div>
  );
}

export default ViewingRequestForm;
