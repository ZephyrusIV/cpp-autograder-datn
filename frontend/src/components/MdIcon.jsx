export function MdIcon({
  name,
  filled = false,
  size = 20,
  weight = 400,
  className = '',
  style,
  ...rest
}) {
  const numericSize = typeof size === 'number' ? size : 24;
  const opsz = Math.min(Math.max(numericSize, 20), 48);

  return (
    <span
      className={`material-symbols-rounded md-icon ${className}`.trim()}
      aria-hidden="true"
      style={{
        fontSize: typeof size === 'number' ? `${size}px` : size,
        fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' ${weight}, 'GRAD' 0, 'opsz' ${opsz}`,
        ...style,
      }}
      {...rest}
    >
      {name}
    </span>
  );
}
