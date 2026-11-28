import { Link } from "react-router-dom";
import ListingCard from "../components/ListingCard";
import {
  ErrorState,
  LoadingState,
  LoadMore,
} from "../components/StateMessages";
import usePaginatedList from "../hooks/usePaginatedList";
import "./Favorites.css";

function Favorites() {
  const {
    items: favorites,
    count,
    hasNext,
    loading,
    loadingMore,
    error,
    moreError,
    reload,
    loadMore,
    removeItem,
  } = usePaginatedList("favorites/");

  // Картка зникає зі списку, коли оголошення прибрали з обраного сердечком
  const handleFavoriteChange = (favoriteId, isFavorite) => {
    if (!isFavorite) removeItem(favoriteId);
  };

  const renderContent = () => {
    if (loading) {
      return <LoadingState text="Завантаження обраного..." />;
    }

    if (error) {
      return <ErrorState message={error} onRetry={reload} />;
    }

    if (favorites.length === 0) {
      return (
        <div className="favorites-empty">
          <div className="favorites-empty-icon">♡</div>
          <h2>Поки що тут порожньо</h2>
          <p>
            Додавай цікаві оголошення в обране, натискаючи на сердечко.
          </p>
          <Link to="/search" className="favorites-search-link">
            Знайти житло
          </Link>
        </div>
      );
    }

    return (
      <>
        <p className="favorites-count">Збережено оголошень: {count}</p>

        <div className="favorites-grid">
          {favorites.map((favorite) => (
            <ListingCard
              key={favorite.id}
              listing={favorite.listing}
              onFavoriteChange={(isFavorite) =>
                handleFavoriteChange(favorite.id, isFavorite)
              }
            />
          ))}
        </div>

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
    <div className="favorites-page">
      <div className="favorites-heading">
        <h1>Обране</h1>
        <p>Оголошення, які ти зберіг для перегляду</p>
      </div>

      {renderContent()}
    </div>
  );
}

export default Favorites;
