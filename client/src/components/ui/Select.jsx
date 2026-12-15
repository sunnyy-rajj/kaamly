/**
 * Native select styled with `.input`.
 * options: [{ value, label }] or an array of strings.
 */
export default function Select({ id, options = [], placeholder, className = '', ...rest }) {
  const normalised = options.map((option) =>
    typeof option === 'string' ? { value: option, label: option } : option
  );

  return (
    <select id={id} className={`input select ${className}`.trim()} {...rest}>
      {placeholder && <option value="">{placeholder}</option>}
      {normalised.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
