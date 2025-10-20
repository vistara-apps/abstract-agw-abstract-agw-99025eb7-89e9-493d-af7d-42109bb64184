/**
 * Format an Ethereum address for display
 */
export function formatAddress(address?: string): string {
  if (!address) return ''
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

/**
 * Format a number with commas and decimal places
 */
export function formatNumber(
  value: number | string,
  decimals: number = 2
): string {
  const num = typeof value === 'string' ? parseFloat(value) : value
  
  if (isNaN(num)) return '0'
  
  return num.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  })
}

/**
 * Format a percentage value
 */
export function formatPercent(value: number, decimals: number = 2): string {
  return `${formatNumber(value, decimals)}%`
}

/**
 * Format currency with symbol
 */
export function formatCurrency(
  value: number | string,
  symbol: string = '$',
  decimals: number = 2
): string {
  return `${symbol}${formatNumber(value, decimals)}`
}

/**
 * Format time difference in human readable format
 */
export function formatTimeAgo(timestamp: number): string {
  const now = Date.now()
  const diff = now - timestamp * 1000 // Convert to milliseconds
  
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  
  if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`
  if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`
  return 'Just now'
}

/**
 * Truncate text to specified length
 */
export function truncateText(text: string, length: number = 50): string {
  if (text.length <= length) return text
  return `${text.slice(0, length)}...`
}

/**
 * Format large numbers with K, M, B suffixes
 */
export function formatCompactNumber(value: number): string {
  if (value >= 1e9) return `${formatNumber(value / 1e9, 2)}B`
  if (value >= 1e6) return `${formatNumber(value / 1e6, 2)}M`
  if (value >= 1e3) return `${formatNumber(value / 1e3, 2)}K`
  return formatNumber(value, 2)
}