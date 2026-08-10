import React, { useContext, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { AdminDataContext } from '../Context/AdminDataContext.js'

const AdminNavbar = () => {
  const [menuOpen, setMenuOpen] = useState(false)
  const { Admin, setAdmin } = useContext(AdminDataContext)
  const navigate = useNavigate()

  useEffect(() => {
    const token = localStorage.getItem('adminToken')
    if (!token || Admin) return

    axios
      .get(`${import.meta.env.VITE_BASE_URL}/api/v1/admins/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .then((response) => {
        if (response.status === 200) {
          setAdmin(response.data?.data ?? null)
        }
      })
      .catch((err) => {
        console.log(err)
        localStorage.removeItem('adminToken')
        setAdmin(null)
      })
  }, [Admin, setAdmin])

  const adminDisplayName =
    Admin?.fullname ||
    Admin?.fullName ||
    Admin?.name ||
    (Admin?.email ? Admin.email.split('@')[0] : '')

  const handleAdminLogout = async () => {
    try {
      const token = localStorage.getItem('adminToken')
      if (token) {
        await axios.get(`${import.meta.env.VITE_BASE_URL}/api/v1/admins/logout`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
      }
    } catch (err) {
      console.log(err)
    } finally {
      localStorage.removeItem('adminToken')
      setAdmin(null)
      setMenuOpen(false)
      navigate('/admin/login')
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/60 bg-white/80 backdrop-blur mt-10">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
            <span className="text-sm font-semibold">SN</span>
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-slate-900">StyleNest Admin</p>
            <p className="text-xs text-slate-500">Operations</p>
          </div>
        </div>

        <div className="hidden items-center gap-8 md:flex">
          <Link to="/admin" className="text-sm font-medium text-slate-700 hover:text-purple-700">
            Dashboard
          </Link>
          <Link to="/admin/menu" className="text-sm font-medium text-slate-700 hover:text-purple-700">
            Products
          </Link>
          <Link to="/admin/orders" className="text-sm font-medium text-slate-700 hover:text-purple-700">
            Orders
          </Link>
          <Link to="/admin/reports" className="text-sm font-medium text-slate-700 hover:text-purple-700">
            Reports
          </Link>
          <Link to="/admin/stock-logs" className="text-sm font-medium text-slate-700 hover:text-purple-700">
            Stock Logs
          </Link>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {Admin ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                <span className="h-8 w-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
                  {adminDisplayName ? adminDisplayName[0]?.toUpperCase() : 'A'}
                </span>
                {adminDisplayName || 'Admin'}
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg">
                  <p className="text-sm font-semibold text-slate-900">
                    {Admin?.fullname || Admin?.fullName || 'Admin'}
                  </p>
                  <p className="text-xs text-slate-500">{Admin?.email}</p>
                  {Admin?.location && <p className="mt-1 text-xs text-slate-500">{Admin.location}</p>}
                  <div className="mt-3 h-px w-full bg-slate-200" />
                  <button
                    type="button"
                    onClick={handleAdminLogout}
                    className="mt-3 w-full rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/admin/login" className="rounded-full px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
              Admin sign in
            </Link>
          )}
          <Link to="/admin" className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
            Admin home
          </Link>
        </div>
      </nav>
    </header>
  )
}

export default AdminNavbar
