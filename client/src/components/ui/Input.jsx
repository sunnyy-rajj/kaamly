/** Text input styled with the shared `.input` class. */
export default function Input({ className = '', ...rest }) {
  return <input className={`input ${className}`.trim()} {...rest} />;
}
