
import { useCallback, useEffect, useRef, useState } from "react"

export default function useFetch(fetcher, dependencies = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const requestId = useRef(0)

  const execute = useCallback(async () => {
    const currentRequest = ++requestId.current

    setLoading(true)
    setError("")
    setData(null)

    try {
      const response = await fetcher()

      if (currentRequest === requestId.current) {
        setData(response)
      }

      return response
    } catch (err) {
      if (currentRequest === requestId.current) {
        setError(
          err.message || "Une erreur est survenue."
        )
      }

      return null
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false)
      }
    }
  }, dependencies)

  useEffect(() => {
    execute()

    return () => {
      requestId.current++
    }
  }, [execute])

  return {
    data,
    setData,
    loading,
    error,
    retry: execute,
  }
}
