// Quick test script to verify Kalshi API authentication
// Run with: node test-kalshi-auth.js

const crypto = require('crypto')
const fs = require('fs')
require('dotenv').config({ path: '.env.local' })

const API_KEY_ID = process.env.KALSHI_API_KEY_ID
const PRIVATE_KEY = process.env.KALSHI_PRIVATE_KEY?.replace(/\\n/g, '\n')
const API_MODE = process.env.KALSHI_API_MODE || 'production'

const BASE_URL =
  API_MODE === 'demo'
    ? 'https://demo-api.kalshi.co/trade-api/v2'
    : 'https://api.elections.kalshi.com/trade-api/v2'

console.log('🔍 Testing Kalshi API Authentication\n')
console.log('API Mode:', API_MODE)
console.log('Base URL:', BASE_URL)
console.log('API Key ID:', API_KEY_ID)
console.log('Private Key:', PRIVATE_KEY ? 'Loaded ✅' : 'Missing ❌')
console.log('\n' + '='.repeat(60) + '\n')

if (!API_KEY_ID || !PRIVATE_KEY) {
  console.error('❌ Missing API credentials in .env.local')
  process.exit(1)
}

function signMessage(message) {
  const sign = crypto.createSign('RSA-SHA256')
  sign.update(message)
  sign.end()

  const signature = sign.sign({
    key: PRIVATE_KEY,
    padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
    saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST,
  })

  return signature.toString('base64')
}

async function testBalance() {
  const method = 'GET'
  const path = '/trade-api/v2/portfolio/balance'
  const timestamp = Date.now().toString()

  console.log('📤 Making request...')
  console.log('Method:', method)
  console.log('Path:', path)
  console.log('Timestamp:', timestamp)

  const message = timestamp + method + path
  console.log('Message to sign:', message)

  const signature = signMessage(message)
  console.log('Signature:', signature.substring(0, 50) + '...')

  const headers = {
    'KALSHI-ACCESS-KEY': API_KEY_ID,
    'KALSHI-ACCESS-SIGNATURE': signature,
    'KALSHI-ACCESS-TIMESTAMP': timestamp,
    'Content-Type': 'application/json',
  }

  console.log('\n' + '='.repeat(60) + '\n')

  try {
    const response = await fetch(BASE_URL + '/portfolio/balance', {
      method: 'GET',
      headers,
    })

    console.log('📥 Response Status:', response.status, response.statusText)

    const data = await response.json()

    if (!response.ok) {
      console.error('❌ API Error:', JSON.stringify(data, null, 2))
      return
    }

    console.log('✅ SUCCESS!\n')
    console.log('Balance Response:', JSON.stringify(data, null, 2))
    console.log('\n' + '='.repeat(60) + '\n')
    console.log('💰 Balance:', data.balance_dollars || '$0.00')
    console.log('💸 Payout:', data.payout_dollars || '$0.00')
  } catch (error) {
    console.error('❌ Request failed:', error.message)
  }
}

testBalance()
