import { useEffect, useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../utils/apiError";
import "./Login.css";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  // дані з реєстрації (якщо користувач прийшов звідти)
  const [welcome] = useState(
    location.state?.registered
      ? { name: location.state.name, email: location.state.email }
      : null
  );

  const [email, setEmail] = useState(location.state?.email ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Прибираємо стан з історії, щоб після оновлення сторінки
  // привітання не з'являлося знову. Стан `from` не чіпаємо.
  useEffect(() => {
    if (location.state?.registered) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    setError("");
    setSubmitting(true);

    try {
      await login(email, password);
      navigate(location.state?.from?.pathname || "/profile", { replace: true });
    } catch (err) {
      console.error(err);

      const status = err.response?.status;

      setError(
        status === 400 || status === 401
          ? "Невірний email або пароль."
          : getErrorMessage(err, "Не вдалося увійти. Спробуйте ще раз.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-icon">⌂</div>

        <div className="login-heading">
          <h1>Вхід у HomeRent</h1>
          <p>
            Увійдіть до свого облікового запису,
            щоб продовжити.
          </p>
        </div>

        {welcome && !error && (
          <div className="login-success" role="status">
            <strong>Вітаємо, {welcome.name}!</strong>
            <span>Акаунт створено. Увійдіть, щоб продовжити.</span>
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="login-form-group">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              placeholder="example@gmail.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="login-form-group">
            <label htmlFor="login-password">Пароль</label>
            <input
              id="login-password"
              type="password"
              placeholder="Введіть пароль"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              autoFocus={Boolean(welcome)}
              required
            />
          </div>

          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}

          <button
            className={`login-submit-button${submitting ? " is-loading" : ""}`}
            type="submit"
            disabled={submitting}
            aria-busy={submitting}
          >
            {submitting && <span className="btn-spinner" aria-hidden="true" />}
            <span>{submitting ? "Вхід..." : "Увійти"}</span>
          </button>
        </form>

        <div className="login-register-link">
          Ще не маєте акаунта?
          <Link to="/register"> Зареєструватися</Link>
        </div>
      </div>
    </div>
  );
}

export default Login;