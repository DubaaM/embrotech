function StudioButton({
  'aria-label': ariaLabel,
  children,
  className = '',
  compactLabel,
  disabled = false,
  icon,
  onClick,
  trailingIcon,
  type = 'button',
  variant = 'primary',
}) {
  return (
    <button
      aria-label={ariaLabel}
      className={`studio-button studio-button--${variant} ${className}`}
      disabled={disabled}
      onClick={onClick}
      type={type}
    >
      {icon ? <span className="studio-button__icon">{icon}</span> : null}
      <span className="studio-button__label">{children}</span>
      {compactLabel ? <span className="studio-button__compact-label">{compactLabel}</span> : null}
      {trailingIcon ? <span className="studio-button__trailing-icon">{trailingIcon}</span> : null}
    </button>
  )
}

export default StudioButton
