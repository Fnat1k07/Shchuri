import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import ConfirmDialog from "./ConfirmDialog";
import { getErrorMessage } from "../utils/apiError";
import "./FavoriteButton.css";

function FavoriteButton({ listing, onFavoriteChange }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Локальна зміна після кліку; прив'язана до id, щоб не "перетікала" на інше оголошення
  const [override, setOverride] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const isFavorite =
    override?.id === listing.id
      ? override.value
      : Boolean(listing.is_favorite);

  const setIsFavorite = (value) => setOverride({ id: listing.id, value });

  const handleClick = async (event) => {
    event.stopPropagation();

    if (!user) {
      navigate("/login");
      return;
    }

    if (loading) return;

    setLoading(true);

    try {
      if (isFavorite) {
        await api.delete(`favorites/${listing.id}/`);
        setIsFavorite(false);
        onFavoriteChange?.(false);
      } else {
        await api.post("favorites/", {
          listing_id: listing.id,
        });
        setIsFavorite(true);
        onFavoriteChange?.(true);
      }
    } catch (error) {
      console.error("Помилка роботи з обраним:", error);
      setErrorMessage(
        getErrorMessage(
          error,
          "Не вдалося змінити список обраного. Спробуйте ще раз."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className={`favorite-button ${isFavorite ? "favorite-active" : ""}`}
        onClick={handleClick}
        disabled={loading}
        aria-label={
          isFavorite ? "Видалити з обраного" : "Додати в обране"
        }
        title={
          isFavorite ? "Видалити з обраного" : "Додати в обране"
        }
      >
        {isFavorite ? "♥" : "♡"}
      </button>

      <ConfirmDialog
        open={Boolean(errorMessage)}
        danger
        showCancel={false}
        title="Не вдалося змінити обране"
        message={errorMessage}
        confirmLabel="Зрозуміло"
        onConfirm={() => setErrorMessage("")}
        onCancel={() => setErrorMessage("")}
      />
    </>
  );
}

export default FavoriteButton;