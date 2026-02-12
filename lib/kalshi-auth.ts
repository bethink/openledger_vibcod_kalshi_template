// Kalshi API Authentication with RSA-PSS Signing
import crypto from 'crypto'

/**
 * Get Kalshi API base URL based on mode (demo or production)
 */
export function getKalshiApiUrl(): string {
  const mode = process.env.KALSHI_API_MODE || 'production'

  if (mode === 'demo') {
    return 'https://demo-api.kalshi.co/trade-api/v2'
  }

  return 'https://api.elections.kalshi.com/trade-api/v2'
}

/**
 * Load Kalshi private key from environment variable
 */
function getPrivateKey(): string {
  const privateKey = process.env.KALSHI_PRIVATE_KEY

  if (!privateKey) {
    throw new Error('KALSHI_PRIVATE_KEY not found in environment variables')
  }

  // Handle both multiline and escaped newline formats
  return privateKey.replace(/\\n/g, '\n')
}

/**
 * Sign a message using RSA-PSS with SHA256
 * @param message - The message to sign (timestamp + method + path)
 * @returns Base64-encoded signature
 */
function signMessage(message: string): string {
  const privateKey = getPrivateKey()

  try {
    const sign = crypto.createSign('RSA-SHA256')
    sign.update(message)
    sign.end()

    const signature = sign.sign({
      key: privateKey,
      padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
      saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST,
    })

    return signature.toString('base64')
  } catch (error) {
    console.error('[Kalshi Auth] Error signing message:', error)
    throw new Error('Failed to sign request. Check KALSHI_PRIVATE_KEY format.')
  }
}

/**
 * Generate authentication headers for Kalshi API requests
 * @param method - HTTP method (GET, POST, DELETE, etc.)
 * @param path - API path WITHOUT query parameters (e.g., "/portfolio/balance")
 * @returns Object with authentication headers
 */
export function generateAuthHeaders(
  method: string,
  path: string
): Record<string, string> {
  const apiKeyId = process.env.KALSHI_API_KEY_ID

  if (!apiKeyId) {
    throw new Error('KALSHI_API_KEY_ID not found in environment variables')
  }

  // Remove query parameters from path before signing
  const pathWithoutQuery = path.split('?')[0]

  // Generate timestamp in milliseconds
  const timestamp = Date.now().toString()

  // Create message string: timestamp + method + path
  const message = timestamp + method.toUpperCase() + pathWithoutQuery

  // Sign the message
  const signature = signMessage(message)

  return {
    'KALSHI-ACCESS-KEY': apiKeyId,
    'KALSHI-ACCESS-SIGNATURE': signature,
    'KALSHI-ACCESS-TIMESTAMP': timestamp,
    'Content-Type': 'application/json',
  }
}

/**
 * Make an authenticated request to Kalshi API
 * @param method - HTTP method
 * @param path - API path (e.g., "/portfolio/balance")
 * @param body - Optional request body for POST/PUT requests
 * @returns Response data
 */
export async function authenticatedKalshiRequest<T>(
  method: string,
  path: string,
  body?: any
): Promise<T> {
  const baseUrl = getKalshiApiUrl()

  // CRITICAL: The signature must include the full path with /trade-api/v2
  // See: https://docs.kalshi.com/getting_started/api_keys
  const fullPath = `/trade-api/v2${path}`
  const headers = generateAuthHeaders(method, fullPath)

  const options: RequestInit = {
    method: method.toUpperCase(),
    headers,
  }

  if (body && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
    options.body = JSON.stringify(body)
  }

  const url = baseUrl + path

  console.log(`[Kalshi Auth] ${method.toUpperCase()} ${path}`)
  console.log(`[Kalshi Auth] Signing path: ${fullPath}`)

  try {
    const response = await fetch(url, options)

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[Kalshi Auth] Error ${response.status}:`, errorText)

      let errorMessage = `Kalshi API error: ${response.status}`
      try {
        const errorJson = JSON.parse(errorText)

        // Kalshi API returns errors in format: { error: { code, message, details } }
        if (errorJson.error && typeof errorJson.error === 'object') {
          const details = errorJson.error.details || errorJson.error.message || errorJson.error.code
          errorMessage = details || errorMessage
        } else if (errorJson.message) {
          errorMessage = errorJson.message
        } else if (errorJson.error && typeof errorJson.error === 'string') {
          errorMessage = errorJson.error
        }
      } catch {
        errorMessage = errorText || errorMessage
      }

      throw new Error(errorMessage)
    }

    const data = await response.json()
    console.log(`[Kalshi Auth] ✅ SUCCESS ${method.toUpperCase()} ${path} - Response:`, JSON.stringify(data, null, 2))
    return data as T
  } catch (error) {
    console.error('[Kalshi Auth] Request failed:', error)
    throw error
  }
}

/**
 * Validate Kalshi API credentials are configured
 */
export function validateKalshiCredentials(): { valid: boolean; error?: string } {
  if (!process.env.KALSHI_API_KEY_ID) {
    return { valid: false, error: 'KALSHI_API_KEY_ID not configured' }
  }

  if (!process.env.KALSHI_PRIVATE_KEY) {
    return { valid: false, error: 'KALSHI_PRIVATE_KEY not configured' }
  }

  return { valid: true }
}
