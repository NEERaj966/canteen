import React, { useContext, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { UserDataContext } from '../Context/UserDataContext.js'
import { OrderDataContext } from '../Context/OrderDataContext.js'

const UserNavbar = () => {
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { user, setUser } = useContext(UserDataContext)
  const { cartCount } = useContext(OrderDataContext)
  const navigate = useNavigate()

  const displayName =
    user?.fullname ||
    user?.fullName ||
    user?.name ||
    (user?.email ? user.email.split('@')[0] : '')

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem('token')
      if (token) {
        await axios.get(`${import.meta.env.VITE_BASE_URL}/api/v1/users/logout`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
      }
    } catch (err) {
      console.log(err)
    } finally {
      localStorage.removeItem('token')
      setUser(null)
      setUserMenuOpen(false)
      setMobileMenuOpen(false)
      navigate('/login')
    }
  }

  const handleNavClick = () => {
    setMobileMenuOpen(false)
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/60 bg-white/80 backdrop-blur mt-10">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
            <span className="text-sm font-semibold">CT</span>
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-slate-900">Canteen</p>
            <p className="text-xs text-slate-500">Fresh & fast</p>
          </div>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <Link
            to="/orders"
            onClick={handleNavClick}
            className="relative rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Order
            {cartCount > 0 && (
              <span className="absolute -right-2 -top-2 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-900">
                {cartCount}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle menu"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
          </button>
        </div>

        <div className="hidden items-center gap-8 md:flex">
          <Link to="/" className="text-sm font-medium text-slate-700 hover:text-purple-700">
            Home
          </Link>
          <Link to="/breakfast" className="text-sm font-medium text-slate-700 hover:text-purple-700">
            Breakfast
          </Link>
          <Link to="/lunch" className="text-sm font-medium text-slate-700 hover:text-purple-700">
            Lunch
          </Link>
          <Link to="/dinner" className="text-sm font-medium text-slate-700 hover:text-purple-700">
            Dinner
          </Link>
          <Link to="/orders" className="text-sm font-medium text-slate-700 hover:text-purple-700">
            Orders
          </Link>
          <Link to="/favorites" className="text-sm font-medium text-slate-700 hover:text-purple-700">
            Favorites
          </Link>
          <Link to="/about" className="text-sm font-medium text-slate-700 hover:text-purple-700">
            About
          </Link>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                <span className="h-8 w-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
                  {displayName ? displayName[0]?.toUpperCase() : 'U'}
                </span>
                {displayName || 'User'}
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg">
                  <p className="text-sm font-semibold text-slate-900">
                    {user?.fullname || user?.fullName || 'User'}
                  </p>
                  <p className="text-xs text-slate-500">{user?.email}</p>
                  <div className="mt-3 h-px w-full bg-slate-200" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-3 w-full rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="rounded-full px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
              Sign in
            </Link>
          )}
          <Link to="/orders" className="relative rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
            Order now
            {cartCount > 0 && (
              <span className="absolute -right-2 -top-2 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-900">
                {cartCount}
              </span>
            )}
          </Link>
        </div>
      </nav>

      <div className={`md:hidden ${mobileMenuOpen ? 'block' : 'hidden'}`}>
        <div className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
          <div className="mt-2 grid gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <Link
              to="/"
              onClick={handleNavClick}
              className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Home
            </Link>
            <Link
              to="/breakfast"
              onClick={handleNavClick}
              className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Breakfast
            </Link>
            <Link
              to="/lunch"
              onClick={handleNavClick}
              className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Lunch
            </Link>
            <Link
              to="/dinner"
              onClick={handleNavClick}
              className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Dinner
            </Link>
            <Link
              to="/orders"
              onClick={handleNavClick}
              className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Orders
            </Link>
            <Link
              to="/favorites"
              onClick={handleNavClick}
              className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Favorites
            </Link>
            <Link
              to="/about"
              onClick={handleNavClick}
              className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              About
            </Link>
          </div>

          <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            {user ? (
              <>
                <div className="flex items-center gap-3">
                  <span className="h-9 w-9 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
                    {displayName ? displayName[0]?.toUpperCase() : 'U'}
                  </span>
                  <div className="leading-tight">
                    <p className="text-sm font-semibold text-slate-900">
                      {user?.fullname || user?.fullName || 'User'}
                    </p>
                    <p className="text-xs text-slate-500">{user?.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-3 w-full rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link
                to="/login"
                onClick={handleNavClick}
                className="block w-full rounded-xl bg-slate-900 px-3 py-2 text-center text-xs font-semibold text-white hover:bg-slate-800"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

export default UserNavbar
