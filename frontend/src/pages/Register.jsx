import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Field from "../components/Field";
import { useAuth } from "../context/useAuth";
import { extractErrors } from "../services/api";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    id_card_number: "",
    password: "",
    password_confirmation: "",
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const fieldError = (name) => error?.errors[name]?.[0];

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await register(form);
      navigate("/", { replace: true });
    } catch (err) {
      setError(extractErrors(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-4">
      <h1 className="text-2xl font-bold">Daftar</h1>
      {error && (
        <p className="rounded bg-red-50 p-3 text-red-800">{error.message}</p>
      )}
      <Field
        label="Nama lengkap"
        name="name"
        value={form.name}
        onChange={update}
        error={fieldError("name")}
        required
      />
      <Field
        label="Email"
        name="email"
        type="email"
        value={form.email}
        onChange={update}
        error={fieldError("email")}
        required
      />
      <Field
        label="Nomor telepon"
        name="phone"
        value={form.phone}
        onChange={update}
        error={fieldError("phone")}
        required
      />
      <Field
        label="Nomor KTP (opsional)"
        name="id_card_number"
        value={form.id_card_number}
        onChange={update}
        error={fieldError("id_card_number")}
      />
      <Field
        label="Password (minimal 8 karakter)"
        name="password"
        type="password"
        value={form.password}
        onChange={update}
        error={fieldError("password")}
        required
      />
      <Field
        label="Ulangi password"
        name="password_confirmation"
        type="password"
        value={form.password_confirmation}
        onChange={update}
        required
      />
      <button
        disabled={busy}
        className="w-full rounded bg-teal-800 py-2 font-semibold text-white hover:bg-teal-900 disabled:opacity-60"
      >
        {busy ? "Memproses..." : "Buat akun"}
      </button>
      <p className="text-sm text-stone-600">
        Sudah punya akun?{" "}
        <Link to="/login" className="text-teal-800 hover:underline">
          Masuk
        </Link>
      </p>
    </form>
  );
}
