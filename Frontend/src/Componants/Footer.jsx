import React from 'react'

const Footer = () => {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.2fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                <span className="text-sm font-semibold">CT</span>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Canteen</p>
                <p className="text-xs text-slate-500">Fresh & fast</p>
              </div>
            </div>
            <p className="mt-4 text-sm text-slate-600">
              Healthy, affordable meals prepared daily for students and staff.
            </p>
            <div className="mt-4 flex gap-3 text-slate-400">
              <span className="text-xs">Open: 8 AM - 8 PM</span>
              <span className="text-xs">Campus Block </span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Quick Links</h3>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li>
                <a href="#" className="hover:text-slate-900">Menu</a>
              </li>
              <li>
                <a href="#" className="hover:text-slate-900">Plans</a>
              </li>
              <li>
                <a href="#" className="hover:text-slate-900">Locations</a>
              </li>
              <li>
                <a href="#" className="hover:text-slate-900">Contact</a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Contact</h3>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li>Phone: +91 98765 43210</li>
              <li>Email: hello@canteen.in</li>
              <li>Support: Mon - Sat, 9 AM - 6 PM</li>
            </ul>
            <div className="mt-4 flex gap-3">
              <button className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                WhatsApp
              </button>
              <button className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800">
                Email Us
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© 2026 Canteen. All rights reserved.</p>
          <div className="flex gap-4">
            <a href="#" className="hover:text-slate-700">Privacy</a>
            <a href="#" className="hover:text-slate-700">Terms</a>
            <a href="#" className="hover:text-slate-700">Support</a>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
