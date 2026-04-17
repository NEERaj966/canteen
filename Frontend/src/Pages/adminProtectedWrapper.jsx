import React, { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { AdminDataContext } from '../Context/AdminDataContext.js'

const AdminProtectedWrapper = ({ children }) => {
  const token = localStorage.getItem('adminToken')
  const navigate = useNavigate()
  const { setAdmin } = useContext(AdminDataContext)
  const [isLoading, setIsLoading] = useState(() => Boolean(localStorage.getItem('adminToken')))

  useEffect(() => {
    if (!token) {
      navigate('/admin/login')
      return
    }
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
        navigate('/admin/login')
      })
      .finally(() => setIsLoading(false))
  }, [token, navigate, setAdmin])

  if (isLoading) {
    return <div>Loading...</div>
  }

  return <>{children}</>
}

export default AdminProtectedWrapper
