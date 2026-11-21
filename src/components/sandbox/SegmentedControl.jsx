function SegmentedControl({ ariaLabel, className = '', onChange, options, value }) {
  return (
    <div aria-label={ariaLabel} className={`studio-segmented-control ${className}`} role="group">
      {options.map(({ label, value: optionValue }) => (
        <button
          aria-pressed={value === optionValue}
          className="studio-segmented-control__option"
          key={optionValue}
          onClick={() => onChange(optionValue)}
          type="button"
        >
          {label}
        </button>
      ))}
    </div>
  )
}

export default SegmentedControl
