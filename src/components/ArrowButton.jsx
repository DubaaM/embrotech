import { NavLink } from 'react-router-dom'
import './ArrowButton.css'

function ArrowButton({ children, className = '', onClick, to }) {
  return (
    <NavLink className={`arrow-button ${className}`} end onClick={onClick} to={to}>
      {children}
      <span aria-hidden="true" className="arrow-button__arrows">
        {[0, 1].map((arrow) => (
          <svg
            className="arrow-button__arrow"
            fill="none"
            key={arrow}
            viewBox="0 0 24 24"
          >
            <path d="M5 19 19 5M7 5h12v12" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
          </svg>
        ))}
      </span>
    </NavLink>
  )
}

export default ArrowButton
