"use client";
// legacy/login.html + login.js. The old form shipped the admin email and password pre-filled; that is not ported.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword } from "firebase/auth";
import { Icon } from "@/components/ui/Icon";
import { firebase } from "@/lib/firebase/client";
import { validateLoginForm } from "@/lib/validation";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const card = useRef<HTMLDivElement>(null);

  // Already signed in → straight to Add Product.
  useEffect(() => {
    return onAuthStateChanged(firebase().auth, (user) => {
      if (user) router.replace("/admin/add-product");
    });
  }, [router]);

  const showError = (message: string) => {
    setError(message);
    // Shake animation effect
    const el = card.current;
    if (!el) return;
    el.style.transform = "translateX(5px)";
    setTimeout(() => (el.style.transform = "translateX(-5px)"), 100);
    setTimeout(() => (el.style.transform = "translateX(0)"), 200);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const em = email.trim();
    const pw = password.trim();

    const validation = validateLoginForm(em, pw);
    if (!validation.isValid) {
      showError(validation.error!);
      return;
    }

    setLoading(true);
    try {
      await signInWithEmailAndPassword(firebase().auth, em, pw);
      router.replace("/admin/add-product");
    } catch (err) {
      console.error(err);
      const code = (err as { code?: string }).code;
      let errorMessage = "Login failed. Please try again.";
      if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
        errorMessage = "Invalid email or password.";
      } else if (code === "auth/too-many-requests") {
        errorMessage = "Too many failed attempts. Please try again later.";
      } else if (code === "auth/network-request-failed") {
        errorMessage = "Network error. Please check your connection.";
      }
      showError(errorMessage);
      setLoading(false);
    }
  };

  return (
    <div className="main-content">
      <div className="login-card" ref={card}>
        <div className="login-header">
          <h2>MedsWell</h2>
          <p className="mb-0 opacity-75 small">Distributor Admin Panel</p>
        </div>

        <div className="login-body">
          <div id="login-alert" className="alert alert-danger alert-custom" role="alert" style={{ display: error ? "block" : "none" }}>
            <Icon name="circle-exclamation" className="me-2" /> <span id="alert-text">{error ?? "Invalid Credentials"}</span>
          </div>

          <form id="loginForm" onSubmit={onSubmit}>
            <div className="mb-4">
              <label htmlFor="email" className="form-label">
                Email Address
              </label>
              <div className="input-group">
                <span className="input-group-text">
                  <Icon name="envelope" />
                </span>
                <input type="email" className="form-control" id="email" placeholder="admin@medswell.com" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="password" className="form-label">
                Password
              </label>
              <div className="input-group">
                <span className="input-group-text">
                  <Icon name="lock" />
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  className="form-control"
                  id="password"
                  placeholder="Enter password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button type="button" className="input-group-text password-toggle" id="togglePassword" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((s) => !s)}>
                  <Icon name={showPassword ? "eye-slash" : "eye"} />
                </button>
              </div>
            </div>

            <div className="d-flex justify-content-between align-items-center mb-4">
              <div className="form-check">
                <input className="form-check-input" type="checkbox" id="rememberMe" />
                <label className="form-check-label small text-muted" htmlFor="rememberMe">
                  Remember me
                </label>
              </div>
              <a href="#" className="footer-link">
                Forgot Password?
              </a>
            </div>

            <button type="submit" className="btn btn-login" id="loginBtn" disabled={loading}>
              <span id="btn-text">{loading ? "Verifying..." : "Sign In"}</span>
              <span id="btn-loader" className={`spinner-border spinner-border-sm ms-2${loading ? "" : " d-none"}`} role="status" aria-hidden="true"></span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
