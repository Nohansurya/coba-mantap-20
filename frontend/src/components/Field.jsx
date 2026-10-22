export default function Field({ label, name, error, ...inputProps }) {
  return (
    <div className="space-y-1">
      <label
        htmlFor={name}
        className="block text-xs font-bold text-slate-700"
      >
        {label}
      </label>
      <input
        id={name}
        name={name}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-xs text-slate-900 shadow-2xs transition focus:bg-white focus:outline-2 focus:outline-teal-800 ${
          error
            ? "border-rose-400 bg-rose-50/20 text-rose-900"
            : "border-slate-300 hover:border-slate-400"
        }`}
        {...inputProps}
      />
      {error && <p className="text-[11px] font-semibold text-rose-600">{error}</p>}
    </div>
  );
}
