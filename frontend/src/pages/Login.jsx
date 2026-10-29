import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Field from "../components/Field";
import { useAuth } from "../context/useAuth";
import { extractErrors } from "../services/api";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const loggedUser = await login(form.email, form.password);
      const defaultRedirect = loggedUser?.role === "admin" ? "/admin/vehicles" : "/";
      navigate(location.state?.from ?? defaultRedirect, { replace: true });
    } catch (err) {
      setError(extractErrors(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-3xl border border-slate-200/90 bg-white p-8 shadow-xl space-y-6">
        <div className="text-center space-y-1">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-2xl">
            🔐
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Selamat Datang Kembali
          </h1>
          <p className="text-xs text-slate-500">
            Masuk ke akun Anda untuk mengelola sewa & pembayaran armada.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 font-semibold">
            {error.message}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          <Field
            label="Alamat Email"
            name="email"
            type="email"
            placeholder="nama@email.com"
            value={form.email}
            onChange={update}
            error={error?.errors.email?.[0]}
            required
          />
          <Field
            label="Kata Sandi (Password)"
            name="password"
            type="password"
            placeholder="••••••••"
            value={form.password}
            onChange={update}
            error={error?.errors.password?.[0]}
            required
          />

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-teal-800 py-3 text-xs font-bold text-white shadow-md hover:bg-teal-900 transition disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {busy ? (
              <>
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Memproses...</span>
              </>
            ) : (
              <span>Masuk Sekarang →</span>
            )}
          </button>
        </form>

        <div className="border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
          Belum memiliki akun?{" "}
          <Link
            to="/register"
            className="font-bold text-teal-800 hover:underline"
          >
            Daftar Akun Baru
          </Link>
        </div>
      </div>
    </div>
  );
}
