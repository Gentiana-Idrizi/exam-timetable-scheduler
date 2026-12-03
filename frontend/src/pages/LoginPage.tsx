import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { homePathFor, nameFromEmail, useAuth, type User } from "../auth/AuthContext";
import BrandMark from "../components/BrandMark";
import LangSwitch from "../components/LangSwitch";
import { t } from "../i18n";

type Mode = "login" | "register";

export default function LoginPage() {
  const { user, ready, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [studentCode, setStudentCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (ready && user) return <Navigate to={homePathFor(user.role)} replace />;

  const isStudentEmail = /@student\.uni-pr\.edu$/i.test(email.trim());

  function handleEmail(value: string) {
    setEmail(value);
    if (mode === "register" && !nameTouched) setName(nameFromEmail(value));
  }

  function goHome(logged: User) {
    const from = (location.state as { from?: string } | null)?.from;
    navigate(from && from.startsWith(homePathFor(logged.role)) ? from : homePathFor(logged.role), { replace: true });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (mode === "register") {
      if (name.trim().length < 3) return setError(t("Shkruani emrin dhe mbiemrin."));
      if (isStudentEmail && !/^\d{6,20}$/.test(studentCode.trim())) {
        return setError(t("Shkruani ID-në e studentit si në SEMS (vetëm shifra, p.sh. 200719100024)."));
      }
      if (password.length < 8) return setError(t("Fjalëkalimi duhet të ketë të paktën 8 karaktere."));
      if (password !== confirm) return setError(t("Fjalëkalimet nuk përputhen."));
    }
    setBusy(true);
    try {
      goHome(
        mode === "login"
          ? await login(email, password)
          : await register({ email, password, name: name.trim(), studentCode: isStudentEmail ? studentCode.trim() : undefined }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Veprimi dështoi."));
    } finally {
      setBusy(false);
    }
  }

  function switchMode(next: Mode) {
    setMode(next);
    if (next === "register" && !nameTouched) setName(nameFromEmail(email));
    setError(null);
    setPassword("");
    setConfirm("");
  }

  return (
    <div className="login-page">
      <div className="login-page__bg" aria-hidden="true" />

      <div className="login-page__top">
        <BrandMark variant="glass" subtitle={t("Orari i provimeve")} />
        <div className="d-flex align-items-center gap-3">
          <LangSwitch className="lang-switch--glass" />
          <Link to="/" className="back-link d-none d-sm-inline">
            <i className="bi bi-arrow-left me-1" /> {t("Ballina")}
          </Link>
        </div>
      </div>

      <div className="login-page__body">
        <div className="login-page__intro">
          <h1>{t("Universiteti i Prishtinës")}</h1>
          <span className="login-page__est">{t("Fakulteti i Inxhinierisë Elektrike dhe Kompjuterike")}</span>
          <p>{t("Sistemi për caktimin dhe publikimin e orarit të provimeve pa konflikte.")}</p>
        </div>

        <div className="login-page__card">
          <div className="eyebrow">{t("Universiteti i Prishtinës")}</div>
          <h2>{mode === "login" ? t("Qasja") : t("Regjistrimi")}</h2>
          <p className="text-body-secondary mb-4">
            {mode === "login"
              ? t("Hyni me email-in zyrtar të universitetit")
              : t("Krijoni llogarinë me email-in zyrtar të universitetit")}
          </p>

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label htmlFor="email" className="form-label">{t("Email-i zyrtar")}</label>
              <input
                id="email"
                type="email"
                className="form-control"
                placeholder="emri.mbiemri@uni-pr.edu"
                autoComplete="username"
                value={email}
                onChange={(e) => handleEmail(e.target.value)}
                required
                aria-describedby="email-help"
              />
              <div id="email-help" className="form-text">
                {t("Studentët:")} <strong>@student.uni-pr.edu</strong> {t("· Stafi akademik:")} <strong>@uni-pr.edu</strong>
              </div>
            </div>
            {mode === "register" && (
              <div className="mb-3">
                <label htmlFor="name" className="form-label">{t("Emri dhe mbiemri")}</label>
                <input
                  id="name"
                  className="form-control"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => { setName(e.target.value); setNameTouched(true); }}
                  required
                />
              </div>
            )}
            {mode === "register" && isStudentEmail && (
              <div className="mb-3">
                <label htmlFor="studentCode" className="form-label">{t("ID-ja e studentit (nga SEMS)")}</label>
                <input
                  id="studentCode"
                  className="form-control"
                  inputMode="numeric"
                  placeholder={t("p.sh. 200719100024")}
                  value={studentCode}
                  onChange={(e) => setStudentCode(e.target.value.replace(/\s/g, ""))}
                  required
                />
                <div className="form-text">{t("E gjeni në SEMS te profili, poshtë emrit. Përdoret për “Provimet e mia”.")}</div>
              </div>
            )}
            <div className="mb-3">
              <label htmlFor="password" className="form-label">{t("Fjalëkalimi")}</label>
              <div className="password-field">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className="form-control"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? t("Fshih fjalëkalimin") : t("Shfaq fjalëkalimin")}
                >
                  <i className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`} />
                </button>
              </div>
            </div>
            {mode === "register" && (
              <div className="mb-3">
                <label htmlFor="confirm" className="form-label">{t("Përsërit fjalëkalimin")}</label>
                <input
                  id="confirm"
                  type={showPassword ? "text" : "password"}
                  className="form-control"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                />
              </div>
            )}

            {error && (
              <div className="alert alert-danger py-2 small" role="alert">
                <i className="bi bi-exclamation-circle me-2" />
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary w-100 mt-2" disabled={busy}>
              {busy ? <span className="spinner-border spinner-border-sm" /> : mode === "login" ? t("Qasja") : t("Regjistrohu")}
            </button>
          </form>

          <div className="text-center small mt-4">
            {mode === "login" ? (
              <>
                {t("Nuk keni llogari?")}{" "}
                <button type="button" className="btn btn-link btn-sm p-0 align-baseline" onClick={() => switchMode("register")}>
                  {t("Regjistrohuni")}
                </button>
              </>
            ) : (
              <>
                {t("Keni llogari?")}{" "}
                <button type="button" className="btn btn-link btn-sm p-0 align-baseline" onClick={() => switchMode("login")}>
                  {t("Kthehu te qasja")}
                </button>
              </>
            )}
          </div>

          <div className="login-page__hint mt-3">
            <i className="bi bi-shield-lock me-1" /> {t("Qasja lejohet vetëm me email-in zyrtar të Universitetit të Prishtinës. Për probleme me qasjen, kontaktoni administratën e fakultetit.")}
          </div>
        </div>
      </div>
    </div>
  );
}
