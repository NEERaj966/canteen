import React, { createContext, useEffect, useState } from 'react'
import axios from 'axios'

export const UserDataContext = createContext()

const UserContext = ({ children }) => {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) return

    setIsLoading(true)
    axios
      .get(`${import.meta.env.VITE_BASE_URL}/api/v1/users/userProfile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .then((response) => {
        if (response.status === 200) {
          setUser(response.data?.data ?? null)
        }
      })
      .catch((err) => {
        console.log(err)
        localStorage.removeItem('token')
        setUser(null)
      })
      .finally(() => setIsLoading(false))
  }, [])

  return (
    <UserDataContext.Provider value={{ user, setUser, isLoading }}>
      {children}
    </UserDataContext.Provider>
  )
}

export default UserContext
