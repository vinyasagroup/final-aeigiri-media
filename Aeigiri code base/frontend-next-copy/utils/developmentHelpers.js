import React, { useState, useEffect, useCallback } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { DevLog } from '@/utils/devUtils'

// HOC for better error handling and loading states
export const withErrorBoundary = (WrappedComponent, fallback) => {
  const WithErrorBoundaryComponent = (props) => {
    const [hasError, setHasError] = useState(false)
    const [error, setError] = useState(null)

    useEffect(() => {
      const handleError = (event) => {
        setHasError(true)
        setError(event.error)
        DevLog.error('Uncaught error:', event.error)
      }

      window.addEventListener('error', handleError)
      window.addEventListener('unhandledrejection', handleError)

      return () => {
        window.removeEventListener('error', handleError)
        window.removeEventListener('unhandledrejection', handleError)
      }
    }, [])

    if (hasError) {
      if (fallback) {
        return fallback(error, () => setHasError(false))
      }
      
      return (
        <div className="p-4 text-center">
          <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-red-600 mb-2">Something went wrong</p>
          <button 
            onClick={() => setHasError(false)}
            className="text-blue-600 hover:underline"
          >
            Try again
          </button>
        </div>
      )
    }

    return <WrappedComponent {...props} />
  }

  WithErrorBoundaryComponent.displayName = `withErrorBoundary(${WrappedComponent.displayName || WrappedComponent.name})`
  return WithErrorBoundaryComponent
}

// HOC for adding loading states
export const withLoading = (WrappedComponent, LoadingComponent) => {
  const WithLoadingComponent = ({ isLoading, ...props }) => {
    if (isLoading) {
      return LoadingComponent || (
        <div className="flex items-center justify-center p-8">
          <RefreshCw className="h-6 w-6 animate-spin text-blue-600" />
        </div>
      )
    }
    return <WrappedComponent {...props} />
  }

  WithLoadingComponent.displayName = `withLoading(${WrappedComponent.displayName || WrappedComponent.name})`
  return WithLoadingComponent
}

// Hook for handling async operations with proper error and loading states
export const useAsync = (asyncFunction, autoExecute = true) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const execute = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await asyncFunction()
      setData(result)
      DevLog.success('Async operation completed successfully')
      return result
    } catch (err) {
      setError(err)
      DevLog.error('Async operation failed:', err)
      throw err
    } finally {
      setLoading(false)
    }
  }, [asyncFunction])

  useEffect(() => {
    if (autoExecute) {
      execute()
    }
  }, [autoExecute, execute])

  const retry = () => execute()

  return { data, loading, error, retry, execute }
}

// Development-only component wrapper
export const DevOnly = ({ children, fallback = null }) => {
  if (process.env.NODE_ENV !== 'development') {
    return fallback
  }
  return children
}

// Production-only component wrapper
export const ProdOnly = ({ children, fallback = null }) => {
  if (process.env.NODE_ENV !== 'production') {
    return fallback
  }
  return children
}

// Conditional render based on feature flags
export const FeatureFlag = ({ flag, children, fallback = null }) => {
  // In a real app, you'd check against your feature flag service
  const isEnabled = typeof window !== 'undefined' && localStorage.getItem(`feature_${flag}`) === 'true'
  return isEnabled ? children : fallback
}

// Debug render counter
export const useRenderCount = (componentName) => {
  const renderCount = React.useRef(0)
  renderCount.current++
  
  DevLog.info(`🎭 ${componentName} render count: ${renderCount.current}`)
  
  return renderCount.current
}

// Performance measuring hook
export const usePerformance = (name) => {
  useEffect(() => {
    const startTime = performance.now()
    DevLog.time(name)
    
    return () => {
      const endTime = performance.now()
      DevLog.timeEnd(name)
      DevLog.info(`⏱️ ${name} took ${(endTime - startTime).toFixed(2)}ms`)
    }
  }, [name])
}

// Safe component wrapper that catches render errors
export const SafeComponent = ({ children, fallback }) => {
  const [hasError, setHasError] = useState(false)

  if (hasError) {
    return fallback || (
      <div className="p-4 border border-red-200 bg-red-50 rounded">
        <p className="text-red-600 text-sm">Component failed to render</p>
        <button 
          onClick={() => setHasError(false)}
          className="text-red-800 underline text-xs mt-1"
        >
          Retry
        </button>
      </div>
    )
  }

  try {
    return children
  } catch (error) {
    DevLog.error('Render error caught:', error)
    setHasError(true)
    return null
  }
}

// Lazy loading wrapper with better UX
export const LazyWrapper = ({ 
  children, 
  fallback, 
  error = null, 
  retry = null,
  minDelay = 300 
}) => {
  const [showFallback, setShowFallback] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setShowFallback(false), minDelay)
    return () => clearTimeout(timer)
  }, [minDelay])

  if (error) {
    return (
      <div className="p-4 text-center">
        <AlertTriangle className="h-6 w-6 text-red-500 mx-auto mb-2" />
        <p className="text-red-600 mb-2">Failed to load component</p>
        {retry && (
          <button 
            onClick={retry}
            className="text-blue-600 hover:underline text-sm"
          >
            Try again
          </button>
        )}
      </div>
    )
  }

  return (
    <React.Suspense fallback={showFallback ? fallback : null}>
      {children}
    </React.Suspense>
  )
}