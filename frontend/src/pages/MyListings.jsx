import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ListingCard from "../components/ListingCard";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  LoadMore,
} from "../components/StateMessages";
import usePaginatedList from "../hooks/usePaginatedList";

function MyListings() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isOwner = user?.role === "owner";

  const {
    items: listings,
    hasNext,
    loading,
    loadingMore,
    error,
    moreError,
    reload,
    loadMore,
  } = usePaginatedList("listings/mine/", {}, isOwner);

  if (!isOwner) {
    return (
      <div className="my-listings-page">
        <h1>Мої оголошення</h1>
        <EmptyState
          icon="🔒"
          title="Сторінка доступна лише власникам"
          text="Щоб розміщувати оголошення, потрібен акаунт власника житла."
          actionLabel="Знайти житло"
          actionTo="/search"
        />
      </div>
    );
  }

  const renderContent = () => {
    if (loading) {
      return <LoadingState text="Завантаження оголошень..." />;
    }

    if (error) {
      return <ErrorState message={error} onRetry={reload} />;
    }

    if (listings.length === 0) {
      return (
        <EmptyState
          icon="🏠"
          title="У вас поки немає оголошень"
          text="Створіть перше оголошення, і воно з'явиться тут."
          actionLabel="Додати оголошення"
          onAction={() => navigate("/listings/create")}
        />
      );
    }

    return (
      <>
        <div className="my-listings-grid">
          {listings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              showStatus={true}
              onEdit={(id) => navigate(`/listings/${id}/edit`)}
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
    <div className="my-listings-page">
      <div className="my-listings-header">
        <h1>Мої оголошення</h1>

        <button type="button" onClick={() => navigate("/listings/create")}>
          Додати оголошення
        </button>
      </div>

      {renderContent()}
    </div>
  );
}

export default MyListings;
