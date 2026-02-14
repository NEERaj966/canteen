import React, { useEffect, useMemo, useState } from 'react'
import axios from 'axios'

const AdminReports = () => {
    const [orders, setOrders] = useState([])
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')
    const [reportData, setReportData] = useState(null)
    const [analyticsData, setAnalyticsData] = useState(null)

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true)
            setError('')
            try {
                const token = localStorage.getItem('adminToken')
                // Try aggregated reports endpoint first
                try {
                    const aggRes = await axios.get(
                        `${import.meta.env.VITE_BASE_URL}/api/v1/orders/admin/reports`,
                        { headers: { Authorization: `Bearer ${token}` } },
                    )
                    if (aggRes.status === 200 && aggRes.data?.data) {
                        setReportData(aggRes.data.data)
                    }
                } catch (aggErr) {
                    console.warn('Aggregated endpoint failed, falling back to orders', aggErr)
                }

                // Fetch analytics data
                try {
                    const analyticsRes = await axios.get(
                        `${import.meta.env.VITE_BASE_URL}/api/v1/orders/admin/analytics`,
                        { headers: { Authorization: `Bearer ${token}` } },
                    )
                    if (analyticsRes.status === 200 && analyticsRes.data?.data) {
                        setAnalyticsData(analyticsRes.data.data)
                    }
                } catch (analyticsErr) {
                    console.warn('Analytics endpoint failed, falling back to local stats', analyticsErr)
                    setAnalyticsData(null)
                }

                // Fallback: fetch all orders and compute stats locally
                const res = await axios.get(`${import.meta.env.VITE_BASE_URL}/api/v1/orders/admin`, {
                    headers: { Authorization: `Bearer ${token}` },
                })
                if (res.status === 200) {
                    setOrders(res.data?.data ?? [])
                }
            } catch (err) {
                console.error('Error loading reports:', err)
                setError(err?.response?.data?.message || 'Unable to load reports. Please try again.')
            } finally {
                setIsLoading(false)
            }
        }

        fetchData()
    }, [])

    const stats = useMemo(() => {
        const totalOrders = orders.length
        const totalSales = orders.reduce((s, o) => s + Number(o.total || 0), 0)
        const avgOrder = totalOrders ? totalSales / totalOrders : 0

        const dayMap = {};
        const itemMap = new Map();
        const categoryMap = new Map();
        const hourMap = new Map();
        const userMap = new Map();

        (orders || []).forEach((order) => {

            const dateKey = order?.createdAt
                ? new Date(order.createdAt).toISOString().slice(0, 10)
                : "unknown";

            dayMap[dateKey] = (dayMap[dateKey] || 0) + Number(order?.total || 0);

            const createdAt = order?.createdAt ? new Date(order.createdAt) : null
            if (createdAt) {
                const hour = createdAt.getHours()
                const existingHour = hourMap.get(hour) || { orders: 0, sales: 0 }
                hourMap.set(hour, {
                    orders: existingHour.orders + 1,
                    sales: existingHour.sales + Number(order?.total || 0),
                })
            }

            const user = order?.user || {}
            const userId = user?._id || user?.id
            if (userId) {
                const existingUser = userMap.get(userId) || {
                    orders: 0,
                    sales: 0,
                    name: user?.fullname || user?.fullName || user?.name || '',
                    email: user?.email || '',
                }
                userMap.set(userId, {
                    orders: existingUser.orders + 1,
                    sales: existingUser.sales + Number(order?.total || 0),
                    name: existingUser.name,
                    email: existingUser.email,
                })
            }

            (order?.items || []).forEach((it) => {

                const name = it?.name || "Unknown";
                const qty = Number(it?.quantity || 0);
                const rev = Number(
                    it?.lineTotal ?? (Number(it?.unitPrice || 0) * qty)
                );

                // Item Map
                const existing = itemMap.get(name) || { qty: 0, rev: 0 };
                itemMap.set(name, {
                    qty: existing.qty + qty,
                    rev: existing.rev + rev
                });

                // Category Map
                const cat = it?.category || "Other";
                const currentCatRev = categoryMap.get(cat) || 0;
                categoryMap.set(cat, currentCatRev + rev);
            });
        });

        const topItems = Array.from(itemMap.entries())
            .map(([name, v]) => ({ name, qty: v.qty, rev: v.rev }))
            .sort((a, b) => b.qty - a.qty)

        const salesByCategory = Array.from(categoryMap.entries()).map(([cat, rev]) => ({ cat, rev }))

        const days = Object.entries(dayMap).sort((a, b) => a[0].localeCompare(b[0]))

        const salesByHour = Array.from(hourMap.entries())
            .map(([hour, v]) => ({ hour, orders: v.orders, sales: v.sales }))
            .sort((a, b) => (b.orders - a.orders) || (b.sales - a.sales))

        const topUsers = Array.from(userMap.entries())
            .map(([userId, v]) => ({
                userId,
                name: v.name,
                email: v.email,
                orders: v.orders,
                sales: v.sales,
            }))
            .sort((a, b) => (b.sales - a.sales) || (b.orders - a.orders))
            .slice(0, 10)

        const peakHours = salesByHour.slice(0, 5)

        return { totalOrders, totalSales, avgOrder, topItems, salesByCategory, days, salesByHour, peakHours, topUsers }
    }, [orders])

    const display = useMemo(() => {
        let base = stats

        if (reportData) {
            const totalOrders = reportData.totals?.totalOrders || 0
            const totalSales = Number(reportData.totals?.totalSales || 0)
            const avgOrder = Number(reportData.totals?.avgOrder || 0)

            const topItems = (reportData.topItems || []).map((it) => ({ name: it.name, qty: it.qty, rev: it.rev }))
            const salesByCategory = (reportData.salesByCategory || []).map((c) => ({ cat: c.category ?? c._id ?? c.cat, rev: c.rev }))

            const days = (reportData.daily || [])
                .map((d) => [d.date, d.sales])
                .sort((a, b) => a[0].localeCompare(b[0]))

            base = { ...stats, totalOrders, totalSales, avgOrder, topItems, salesByCategory, days }
        }

        if (analyticsData) {
            const analyticsDays = (analyticsData.salesByDay || [])
                .map((d) => [d.date, d.sales])
                .sort((a, b) => a[0].localeCompare(b[0]))

            return {
                ...base,
                days: analyticsDays.length > 0 ? analyticsDays : base.days,
                salesByHour: analyticsData.salesByHour || base.salesByHour || [],
                peakHours: analyticsData.peakHours || base.peakHours || [],
                topUsers: analyticsData.topUsers || base.topUsers || [],
            }
        }

        return base
    }, [reportData, analyticsData, stats])

    if (isLoading) {
        return (
            <div className="mx-auto max-w-6xl px-4 py-10">
                <p className="text-sm text-slate-600">Loading reports...</p>
            </div>
        )
    }

    if (error) {
        return (
            <div className="mx-auto max-w-6xl px-4 py-10">
                <p className="text-sm font-semibold text-rose-700">{error}</p>
            </div>
        )
    }

    const maxDayValue = Math.max(...(display.days.map((d) => d[1]) || [0]), 1)

    return (
        <div className="bg-white">
            <section className="bg-gradient-to-b from-amber-50 to-white py-10">
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                    <p className="text-sm font-semibold uppercase tracking-widest text-amber-700">Admin Reports</p>
                    <h1 className="mt-3 text-3xl font-bold text-slate-900 sm:text-4xl">Canteen analytics</h1>
                    <p className="mt-2 text-sm text-slate-600">Key metrics and trends to improve sales and operations.</p>
                </div>
            </section>

            <section className="py-10">
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="rounded-2xl border border-slate-200 bg-white p-6">
                            <p className="text-xs text-slate-500">Total sales</p>
                            <p className="mt-2 text-2xl font-bold text-slate-900">₹{Number(display.totalSales || 0).toFixed(2)}</p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-6">
                            <p className="text-xs text-slate-500">Total orders</p>
                            <p className="mt-2 text-2xl font-bold text-slate-900">{Number(display.totalOrders || 0)}</p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-6">
                            <p className="text-xs text-slate-500">Average order value</p>
                            <p className="mt-2 text-2xl font-bold text-slate-900">₹{Number(display.avgOrder || 0).toFixed(2)}</p>
                        </div>
                    </div>

                    <div className="mt-6 grid gap-6 lg:grid-cols-2">
                        <div className="rounded-2xl border border-slate-200 bg-white p-6">
                            <h3 className="text-sm font-semibold text-slate-900">Top selling items</h3>
                            {display.topItems.length === 0 ? (
                                <p className="mt-2 text-sm text-slate-500">No sales data yet.</p>
                            ) : (
                                <ul className="mt-3 space-y-2">
                                    {display.topItems.slice(0, 8).map((it) => (
                                        <li key={it.name} className="flex items-center justify-between">
                                            <div>
                                                <p className="font-semibold text-slate-900">{it.name}</p>
                                                <p className="text-xs text-slate-500">Qty: {it.qty}</p>
                                            </div>
                                            <p className="font-semibold text-slate-900">₹{it.rev.toFixed(2)}</p>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-6">
                            <h3 className="text-sm font-semibold text-slate-900">Sales by category</h3>
                            {display.salesByCategory.length === 0 ? (
                                <p className="mt-2 text-sm text-slate-500">No category data yet.</p>
                            ) : (
                                <div className="mt-3 space-y-2">
                                    {display.salesByCategory.map((c) => (
                                        <div key={c.cat} className="flex items-center justify-between">
                                            <p className="text-sm text-slate-700">{c.cat}</p>
                                            <p className="font-semibold text-slate-900">₹{Number(c.rev || 0).toFixed(2)}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="mt-6 grid gap-6 lg:grid-cols-2">
                        <div className="rounded-2xl border border-slate-200 bg-white p-6">
                            <h3 className="text-sm font-semibold text-slate-900">Peak hours</h3>
                            {(!display.peakHours || display.peakHours.length === 0) ? (
                                <p className="mt-2 text-sm text-slate-500">No hour data yet.</p>
                            ) : (
                                <ul className="mt-3 space-y-2">
                                    {display.peakHours.map((hourData) => {
                                        const hour = Number(hourData.hour)
                                        const label = Number.isNaN(hour)
                                            ? 'Unknown'
                                            : `${String(hour).padStart(2, '0')}:00 - ${String((hour + 1) % 24).padStart(2, '0')}:00`
                                        return (
                                            <li key={hourData.hour} className="flex items-center justify-between">
                                                <div>
                                                    <p className="font-semibold text-slate-900">{label}</p>
                                                    <p className="text-xs text-slate-500">{hourData.orders} orders</p>
                                                </div>
                                                <p className="font-semibold text-slate-900">₹{Number(hourData.sales || 0).toFixed(2)}</p>
                                            </li>
                                        )
                                    })}
                                </ul>
                            )}
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-6">
                            <h3 className="text-sm font-semibold text-slate-900">Top customers</h3>
                            {(!display.topUsers || display.topUsers.length === 0) ? (
                                <p className="mt-2 text-sm text-slate-500">No customer data yet.</p>
                            ) : (
                                <ul className="mt-3 space-y-2">
                                    {display.topUsers.map((user) => (
                                        <li key={user.userId} className="flex items-center justify-between">
                                            <div>
                                                <p className="font-semibold text-slate-900">{user.name || 'User'}</p>
                                                <p className="text-xs text-slate-500">{user.email || '—'}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xs text-slate-500">{user.orders} orders</p>
                                                <p className="font-semibold text-slate-900">₹{Number(user.sales || 0).toFixed(2)}</p>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>

                    <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
                        <h3 className="text-sm font-semibold text-slate-900">Sales over time</h3>
                        <p className="mt-2 text-xs text-slate-500">Daily sales (by date)</p>

                        <div className="mt-4 flex items-end gap-3 overflow-x-auto py-4">
                            {display.days.length === 0 ? (
                                <p className="text-sm text-slate-500">No time-series data available.</p>
                            ) : (
                                display.days.map(([date, value]) => {
                                    const val = Number(value || 0)
                                    const height = Math.round((val / maxDayValue) * 120)
                                    return (
                                        <div key={date} className="flex w-12 flex-col items-center">
                                            <div
                                                title={`${date} — ₹${val.toFixed(2)}`}
                                                className="w-8 rounded-t-lg bg-amber-500"
                                                style={{ height: `${height}px` }}
                                            />
                                            <p className="mt-2 text-xs text-slate-500 text-center">{date.slice(5)}</p>
                                        </div>
                                    )
                                })
                            )}
                        </div>
                    </div>
                </div>
            </section>
        </div>
    )
}

export default AdminReports
