"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import { API_BASE_URL } from "@/lib/api";

export default function AdminLoginPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isChecking, setIsChecking] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        if (response.ok && active) {
          router.replace("/admin/dashboard");
          return;
        }
      } catch {
        // Backend may be unavailable; allow the login form to appear.
      }

      if (active) setIsChecking(false);
    }

    checkSession();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password }),
      });

      if (!response.ok) {
        let message = "Unable to sign in. Check your credentials.";

        try {
          const result = await response.json();
          if (typeof result.detail === "string") {
            message = result.detail;
          }
        } catch {
          // Keep the default error message.
        }

        throw new Error(message);
      }

      router.replace("/admin/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isChecking) {
    return (
      <main className="admin-login-page">
        <div className="admin-login-loading">Checking admin session...</div>
      </main>
    );
  }

  return (
    <main className="admin-login-page">
      <div className="admin-login-glow admin-login-glow-one" />
      <div className="admin-login-glow admin-login-glow-two" />

      <section className="admin-login-card">
        <Link href="/" className="admin-back-link">
          <ArrowLeft size={15} />
          Back to portfolio
        </Link>

        <div className="admin-login-icon">
          <ShieldCheck size={27} />
        </div>

        <p className="admin-login-eyebrow">PRIVATE WORKSPACE</p>
        <h1>
          Admin <span className="gradient-text">Login.</span>
        </h1>
        <p className="admin-login-description">
          Sign in to manage project inquiries and your portfolio workspace.
        </p>

        <form className="admin-login-form" onSubmit={handleLogin}>
          <label htmlFor="admin-username">Username</label>
          <input
            id="admin-username"
            type="text"
            autoComplete="username"
            placeholder="Enter admin username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            minLength={3}
            maxLength={50}
            required
          />

          <label htmlFor="admin-password">Password</label>
          <div className="admin-password-field">
            <LockKeyhole size={17} />
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={14}
              maxLength={256}
              required
            />
          </div>

          {error && (
            <p className="admin-login-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Signing in..." : "Secure Sign In"}
          </button>
        </form>

        
      </section>
    </main>
  );
}
