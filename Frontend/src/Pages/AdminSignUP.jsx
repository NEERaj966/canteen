import React, { useContext, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { AdminDataContext } from '../Context/AdminContext.jsx'

const AdminSignUP = () => {
  const [fullname, setFullname] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [location, setLocation] = useState('')
  const [isValid, setIsValid] = useState(false)

  useEffect(() => {
    if (fullname.trim() && email.includes('@gmail.com') && password.length >= 6 && location.trim()) {
      setIsValid(true)
    } else {
      setIsValid(false)
    }
  }, [fullname, email, password, location])

  const navigate = useNavigate()
  const { setAdmin } = useContext(AdminDataContext)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!isValid) return

    const admin = {
      fullname,
      email,
      password,
      location,
    }

    const res = await axios.post(`${import.meta.env.VITE_BASE_URL}/api/v1/admins/register`, admin)
    if (res.status === 201 || res.status === 200) {
      const data = res.data?.data
      setAdmin(data?.user)
      if (data?.token) {
        localStorage.setItem('adminToken', data.token)
      }
      navigate('/admin')
    }

    setEmail('')
    setPassword('')
    setFullname('')
    setLocation('')
  }

  return (
    <section className="relative min-h-screen overflow-hidden bg-[#FFF7ED]">
      <div className="pointer-events-none absolute -left-32 top-10 h-72 w-72 rounded-full bg-amber-200/50 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 top-32 h-72 w-72 rounded-full bg-rose-200/40 blur-3xl" />
      <div className="mx-auto flex min-h-screen max-w-6xl items-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid w-full gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-white px-3 py-1 text-xs font-semibold text-amber-700">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Admin Access
            </div>
            <h1 className="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl">
              Set up your canteen admin account
            </h1>
            <p className="mt-4 max-w-xl text-slate-600">
              Manage menus, pricing, and daily specials for your location.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-amber-100 bg-white/80 p-4 shadow-sm">
                <p className="text-sm font-semibold text-slate-900">Menu control</p>
                <p className="mt-1 text-xs text-slate-600">Edit items and categories in minutes.</p>
              </div>
              <div className="rounded-2xl border border-amber-100 bg-white/80 p-4 shadow-sm">
                <p className="text-sm font-semibold text-slate-900">Live updates</p>
                <p className="mt-1 text-xs text-slate-600">Push changes instantly to users.</p>
              </div>
              <div className="rounded-2xl border border-amber-100 bg-white/80 p-4 shadow-sm">
                <p className="text-sm font-semibold text-slate-900">Pickup slots</p>
                <p className="mt-1 text-xs text-slate-600">Keep lines moving during rush.</p>
              </div>
              <div className="rounded-2xl border border-amber-100 bg-white/80 p-4 shadow-sm">
                <p className="text-sm font-semibold text-slate-900">Reports</p>
                <p className="mt-1 text-xs text-slate-600">Track popular items each day.</p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg shadow-amber-100/60 sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Admin Sign Up</h2>
                <p className="mt-1 text-sm text-slate-600">Create an admin account.</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-white">
                <span className="text-xs font-semibold">CT</span>
              </div>
            </div>

            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <div>
                <label className="text-xs font-semibold text-slate-600">Full name</label>
                <input
                  name="fullname"
                  value={fullname}
                  onChange={(e) => setFullname(e.target.value)}
                  placeholder="e.g., Neeraj Sharma"
                  className="mt-1 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Email</label>
                <input
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g., admin@canteen.com"
                  className="mt-1 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Password</label>
                <input
                  name="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password"
                  className="mt-1 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Location</label>
                <input
                  name="location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Main Campus Canteen"
                  className="mt-1 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={!isValid}
                className={`w-full rounded-2xl px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 
                ${isValid ? 'bg-black text-white hover:bg-gray-900' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}
            `}
              >
                Create admin account
              </button>
            </form>

            <p className="mt-5 text-xs text-slate-500">
              Already have an admin account?{' '}
              <Link className="font-semibold text-amber-700 hover:text-amber-800" to="/admin/login">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

export default AdminSignUP
