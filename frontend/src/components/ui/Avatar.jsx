const getInitials = (name) =>
  name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

export default function Avatar({ name, className = 'size-9 text-xs' }) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full bg-emerald-50 font-semibold text-emerald-700 ${className}`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  )
}
