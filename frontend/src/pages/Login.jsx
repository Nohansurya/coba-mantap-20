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
      await login(form.email, form.password);
      navigate(location.state?.from ?? "/", { replace: true });
    } catch (err) {
      setError(extractErrors(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-4">
      <h1 className="text-2xl font-bold">Masuk</h1>
      {error && (
        <p className="rounded bg-red-50 p-3 text-red-800">{error.message}</p>
      )}
      <Field
        label="Email"
        name="email"
        type="email"
        value={form.email}
        onChange={update}
        error={error?.errors.email?.[0]}
        required
      />
      <Field
        label="Password"
        name="password"
        type="password"
        value={form.password}
        onChange={update}
        error={error?.errors.password?.[0]}
        required
      />
      <button
        disabled={busy}
        className="w-full rounded bg-teal-800 py-2 font-semibold text-white hover:bg-teal-900 disabled:opacity-60"
      >
        {busy ? "Memproses..." : "Masuk"}
      </button>
      <p className="text-sm text-stone-600">
        Belum punya akun?{" "}
        <Link to="/register" className="text-teal-800 hover:underline">
          Daftar
        </Link>
      </p>
    </form>
  );
}
