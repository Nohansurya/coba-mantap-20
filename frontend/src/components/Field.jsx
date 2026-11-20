export default function Field({ label, name, error, ...inputProps }) {
  return (
    <div className="space-y-1">
      <label
        htmlFor={name}
        className="block text-xs font-bold text-slate-700 dark:text-slate-300"
      >
        {label}
      </label>
      <input
        id={name}
        name={name}
        className={`w-full rounded-xl border bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 shadow-2xs transition focus:bg-white dark:focus:bg-slate-800 focus:outline-2 focus:outline-blue-600 ${
          error
            ? "border-rose-400 bg-rose-50/20 text-rose-900 dark:border-rose-600 dark:text-rose-200"
            : "border-slate-300 dark:border-white/10 hover:border-slate-400 dark:hover:border-white/20"
        }`}
        {...inputProps}
      />
      {error && <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}