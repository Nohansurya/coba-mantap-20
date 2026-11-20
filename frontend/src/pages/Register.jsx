import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Field from "../components/Field";
import { useAuth } from "../context/useAuth";
import { extractErrors } from "../services/api";
import { IconUserPlus } from "../components/Icons";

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
  const fieldError = (name) => error?.errors?.[name]?.[0];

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
    <div className="mx-auto max-w-lg py-8 text-slate-800 dark:text-slate-100">
      <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#1E293B] p-8 shadow-xl space-y-6">
        <div className="text-center space-y-1">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
            <IconUserPlus className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Registrasi Akun Penyewa
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Daftar akun untuk kemudahan booking armada dan pencatatan transaksi sewa.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 dark:border-rose-800/40 bg-rose-50 dark:bg-rose-950/40 p-3.5 text-xs text-rose-800 dark:text-rose-300 font-semibold">
            {error.message}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          <Field
            label="Nama Lengkap"
            name="name"
            placeholder="Contoh: Budi Santoso"
            value={form.name}
            onChange={update}
            error={fieldError("name")}
            required
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Alamat Email"
              name="email"
              type="email"
              placeholder="budi@gmail.com"
              value={form.email}
              onChange={update}
              error={fieldError("email")}
              required
            />
            <Field
              label="Nomor WhatsApp / HP"
              name="phone"
              placeholder="081234567890"
              value={form.phone}
              onChange={update}
              error={fieldError("phone")}
              required
            />
          </div>

          <Field
            label="Nomor KTP (Opsional)"
            name="id_card_number"
            placeholder="16 digit NIK KTP Anda"
            value={form.id_card_number}
            onChange={update}
            error={fieldError("id_card_number")}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Kata Sandi (Min. 8 karakter)"
              name="password"
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={update}
              error={fieldError("password")}
              required
            />
            <Field
              label="Ulangi Kata Sandi"
              name="password_confirmation"
              type="password"
              placeholder="••••••••"
              value={form.password_confirmation}
              onChange={update}
              required
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 py-3.5 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {busy ? (
              <>
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Mendaftarkan Akun...</span>
              </>
            ) : (
              <span>Daftar Akun Sekarang →</span>
            )}
          </button>
        </form>

        <div className="border-t border-slate-100 dark:border-white/10 pt-4 text-center text-xs text-slate-500 dark:text-slate-400">
          Sudah memiliki akun?{" "}
          <Link to="/login" className="font-bold text-blue-600 dark:text-blue-400 hover:underline">
            Masuk ke Akun
          </Link>
        </div>
      </div>
    </div>
  );
}