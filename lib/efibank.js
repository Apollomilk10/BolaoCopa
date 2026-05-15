import path from 'path'
import fs from 'fs'

const CLIENT_ID = process.env.EFIBANK_CLIENT_ID
const CLIENT_SECRET = process.env.EFIBANK_CLIENT_SECRET
const PIX_KEY = process.env.EFIBANK_PIX_KEY
const CERT_PATH = process.env.EFIBANK_CERT_PATH || './producao-918316-PagamentoBolao.p12'
const SANDBOX = process.env.EFIBANK_SANDBOX === 'true'

const BASE_URL = SANDBOX
  ? 'https://pix-h.api.efipay.com.br'
  : 'https://pix.api.efipay.com.br'

async function getToken() {
  const credentials = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64')

  const certPath = path.resolve(process.cwd(), CERT_PATH)
  const cert = fs.readFileSync(certPath)

  const { Agent } = await import('https')
  const agent = new Agent({
    pfx: cert,
    passphrase: ''
  })

  const res = await fetch(`${BASE_URL}/oauth/token`, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${credentials}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ grant_type: 'client_credentials' }),
    // @ts-ignore
    agent
  })

  const data = await res.json()
  return data.access_token
}

export async function criarCobrancaPix(txid, valor = '1.00', descricao = 'Palpite Bolão Copa') {
  const token = await getToken()

  const certPath = path.resolve(process.cwd(), CERT_PATH)
  const cert = fs.readFileSync(certPath)
  const { Agent } = await import('https')
  const agent = new Agent({ pfx: cert, passphrase: '' })

  const body = {
    calendario: { expiracao: 3600 },
    valor: { original: valor },
    chave: PIX_KEY,
    solicitacaoPagador: descricao
  }

  const res = await fetch(`${BASE_URL}/v2/cob/${txid}`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body),
    // @ts-ignore
    agent
  })

  const data = await res.json()
  return data
}

export async function gerarQRCode(locId) {
  const token = await getToken()

  const certPath = path.resolve(process.cwd(), CERT_PATH)
  const cert = fs.readFileSync(certPath)
  const { Agent } = await import('https')
  const agent = new Agent({ pfx: cert, passphrase: '' })

  const res = await fetch(`${BASE_URL}/v2/loc/${locId}/qrcode`, {
    headers: { 'Authorization': `Bearer ${token}` },
    // @ts-ignore
    agent
  })

  const data = await res.json()
  return data
}

export async function consultarPagamento(txid) {
  const token = await getToken()

  const certPath = path.resolve(process.cwd(), CERT_PATH)
  const cert = fs.readFileSync(certPath)
  const { Agent } = await import('https')
  const agent = new Agent({ pfx: cert, passphrase: '' })

  const res = await fetch(`${BASE_URL}/v2/cob/${txid}`, {
    headers: { 'Authorization': `Bearer ${token}` },
    // @ts-ignore
    agent
  })

  const data = await res.json()
  return data
}
