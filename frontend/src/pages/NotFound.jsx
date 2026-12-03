import { Link, useNavigate } from "react-router-dom";
import "./NotFound.css";

function NotFound({
  title = "Сторінку не знайдено",
  text = "Можливо, посилання застаріло або адресу введено неправильно.",
}) {
  const navigate = useNavigate();

  return (
    <div className="not-found">
      <div className="not-found-code">404</div>
      <h1>{title}</h1>
      <p>{text}</p>

      <div className="not-found-actions">
        <Link to="/" className="not-found-primary">
          На головну
        </Link>
        <Link to="/search" className="not-found-secondary">
          Знайти житло
        </Link>
        <button
          type="button"
          className="not-found-secondary"
          onClick={() => navigate(-1)}
        >
          Назад
        </button>
      </div>
    </div>
  );
}

export default NotFound;
