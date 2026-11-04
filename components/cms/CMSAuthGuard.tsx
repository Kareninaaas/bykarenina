"use client";

import { useEffect, useState, ReactNode } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import Link from "next/link";

export default function CMSAuthGuard({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Form states
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loginError, setLoginError] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setIsSubmitting(true);

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err: any) {
      // Don't clutter console with standard credential failure
      if (
        err.code === "auth/invalid-credential" ||
        err.code === "auth/wrong-password" ||
        err.code === "auth/user-not-found"
      ) {
        setLoginError("Email atau password tidak sesuai. Pastikan akun sudah dibuat dan provider Email/Password sudah aktif di Firebase Console.");
      } else if (err.code === "auth/too-many-requests") {
        setLoginError("Terlalu banyak percobaan gagal. Silakan tunggu beberapa saat.");
      } else if (err.code === "auth/operation-not-allowed") {
        setLoginError("Provider Email/Password belum diaktifkan di Firebase Console (Authentication > Sign-in method).");
      } else {
        setLoginError(err.message || "Akses ditolak.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center font-mono text-xs text-neutral-500">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 animate-ping rounded-full bg-neutral-900" />
          <span>Verifying authentication...</span>
        </div>
      </div>
    );
  }

  // Not logged in -> Render Private Admin Login screen (NO REGISTRATION FORM)
  if (!user) {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-sm flex-col items-center justify-center px-4 font-mono">
        <div className="w-full rounded-xl border border-black/10 bg-white p-7 shadow-xs">
          <div className="mb-6 space-y-1 text-center">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-black text-xs font-bold text-white mb-2">
              K
            </span>
            <h1 className="text-base font-bold text-neutral-900">Studio CMS Login</h1>
            <p className="text-[11px] text-neutral-500">
              Private access only. Registration is disabled.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            {loginError && (
              <div className="rounded border border-rose-200 bg-rose-50 p-2.5 text-[11px] text-rose-700 leading-relaxed">
                {loginError}
              </div>
            )}

            <div>
              <label className="mb-1 block text-neutral-600 font-medium">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@karenina.studio"
                className="w-full rounded border border-black/15 bg-neutral-50 px-3 py-2 text-neutral-900 focus:border-black focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-neutral-600 font-medium">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded border border-black/15 bg-neutral-50 px-3 py-2 text-neutral-900 focus:border-black focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 w-full rounded bg-neutral-900 py-2.5 font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-50"
            >
              {isSubmitting ? "Authenticating..." : "Sign In to CMS"}
            </button>
          </form>

          <div className="mt-6 border-t border-black/6 pt-4 text-center">
            <Link
              href="/"
              className="text-[11px] text-neutral-400 hover:text-black transition"
            >
              ← Back to portfolio site
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Logged in user: Render content with admin status & sign-out button
  return (
    <>
      <div className="mb-4 flex items-center justify-between border-b border-black/6 pb-3 text-xs text-neutral-500 font-mono">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span>Signed in as <strong className="text-neutral-800">{user.email}</strong></span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="text-[11px] text-neutral-500 hover:text-rose-600 transition"
        >
          [Sign Out]
        </button>
      </div>
      {children}
    </>
  );
}

