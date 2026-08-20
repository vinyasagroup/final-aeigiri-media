// Developer utilities for enhanced debugging and development experience

/**
 * Environment detection utilities
 */
export const ENV = {
  isDev: process.env.NODE_ENV === 'development',
  isProd: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  
  get mode() {
    return process.env.NODE_ENV
  },
  
  get isDevMode() {
    return this.isDev
  },
  
  get isProdMode() {
    return this.isProd
  }
}

/**
 * Enhanced console logging for development
 */
export const DevLog = {
  info: (message, ...args) => {
    if (ENV.isDev) {
      console.log(`ℹ️ ${message}`, ...args)
    }
  },
  
  warn: (message, ...args) => {
    if (ENV.isDev) {
      console.warn(`⚠️ ${message}`, ...args)
    }
  },
  
  error: (message, ...args) => {
    if (ENV.isDev) {
      console.error(`❌ ${message}`, ...args)
    }
  },
  
  success: (message, ...args) => {
    if (ENV.isDev) {
      console.log(`✅ ${message}`, ...args)
    }
  },
}
