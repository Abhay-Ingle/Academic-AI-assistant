import { ArrowRight, BookOpen, Check, Eye, EyeOff, GraduationCap, ShieldCheck, Sparkles } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../AuthContext";

const benefits = [
  "Turn your course material into clear answers",
  "Build study plans around your deadlines",
  "Keep your academic profile in one place",
];

export default function AuthPage() {
  const isRegister = useLocation().pathname === "/register";
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = {
      email: String(form.get("email") || "").trim(),
      password: String(form.get("password") || ""),
    };
    try {
      if (isRegister) {
        await register({ ...payload, fullName: String(form.get("fullName") || "").trim() });
      } else {
        await login(payload);
      }
      navigate("/app", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-story">
        <Link className="brand auth-brand" to="/login">
          <span className="brand-mark"><BookOpen size={19} strokeWidth={2.2} /></span>
          <span>scholar<span className="brand-period">.</span></span>
        </Link>
        <div className="story-content">
          <div className="eyebrow"><Sparkles size={14} /> A LITTLE MORE FOCUS. A LOT MORE FLOW.</div>
          <h1>Your ideas deserve<br />a <span>brilliant</span> study partner.</h1>
          <p className="story-copy">A calmer way to make progress. Get help with your coursework, find your focus, and make the most of every study session.</p>
          <div className="benefit-list">
            {benefits.map((benefit) => <div key={benefit}><span className="benefit-check"><Check size={14} /></span>{benefit}</div>)}
          </div>
          <div className="study-card">
            <div className="study-card-top"><span className="study-card-icon"><GraduationCap size={19} /></span><span className="study-card-tag">YOUR SPACE TO GROW</span></div>
            <div className="study-card-title">Small steps, big semester.</div>
            <div className="study-card-copy">Organize your thoughts. Find your next step.</div>
            <div className="study-orbit orbit-one" /><div className="study-orbit orbit-two" />
          </div>
        </div>
        <div className="story-footer"><ShieldCheck size={15} /> Your account. Your data. Your pace.</div>
      </section>

      <section className="auth-form-side">
        <div className="auth-form-wrap">
          <div className="mobile-auth-brand"><span className="brand-mark"><BookOpen size={18} /></span> scholar<span className="brand-period">.</span></div>
          <div className="form-kicker">{isRegister ? "YOUR NEXT CHAPTER STARTS HERE" : "WELCOME BACK"}</div>
          <h2>{isRegister ? "Create your account" : "Good to see you again."}</h2>
          <p className="form-subtitle">{isRegister ? "A focused study space is just a few details away." : "Pick up right where your curiosity left off."}</p>

          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegister && (
              <label className="field-label">Full name
                <input name="fullName" autoComplete="name" placeholder="How should we call you?" required minLength={2} maxLength={80} />
              </label>
            )}
            <label className="field-label">Email address
              <input name="email" type="email" autoComplete="email" placeholder="you@university.edu" required maxLength={254} />
            </label>
            <label className="field-label">Password
              <span className="password-wrap">
                <input name="password" type={showPassword ? "text" : "password"} autoComplete={isRegister ? "new-password" : "current-password"} placeholder={isRegister ? "At least 10 characters" : "Enter your password"} required minLength={isRegister ? 10 : 1} maxLength={128} />
                <button className="password-toggle" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </span>
              {isRegister && <span className="field-hint">Use at least 10 characters.</span>}
            </label>

            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="primary-button auth-submit" disabled={busy}>
              {busy ? "One moment..." : isRegister ? "Create my account" : "Sign in"}
              {!busy && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="auth-switch">
            {isRegister ? "Already have an account?" : "New to Scholar?"}
            <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link>
          </div>
          <div className="auth-privacy"><ShieldCheck size={15} /> Your password is securely hashed, never stored in plain text.</div>
        </div>
      </section>
    </div>
  );
}
