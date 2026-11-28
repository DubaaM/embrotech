import Footer from './Footer'
import Header from './Header'
import AboutFooter from './about/AboutFooter'
import { Outlet, useMatch } from 'react-router-dom'
import useScrollToTop from '../hooks/useScrollToTop'

function Layout() {
  useScrollToTop()
  const isAboutPage = useMatch('/:language/about')

  return (
    <div className={`flex min-h-screen flex-col text-text motion-safe:transition-colors motion-safe:duration-200 motion-safe:ease-out motion-reduce:transition-none${isAboutPage ? ' about-layout' : ''}`}>
      <Header />
      <main className="page-content flex-1">
        <Outlet />
      </main>
      {isAboutPage ? <AboutFooter /> : <Footer />}
    </div>
  )
}

export default Layout
