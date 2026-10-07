export default function Field({ label, name, error, ...inputProps }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1 block text-sm font-medium text-stone-700">
        {label}
      </label>
      <input
        id={name}
        name={name}
        className="w-full rounded border border-stone-300 bg-white px-3 py-2 focus:outline-2 focus:outline-teal-700"
        {...inputProps}
      />
      {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  )
}
