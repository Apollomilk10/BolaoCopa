import { consultarPagamento } from '../../lib/efibank'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
)

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end()

  const { txid } = req.query
  if (!txid) return res.status(400).json({ error: 'txid obrigatório' })

  try {
    const cobranca = await consultarPagamento(txid)
    const pago = cobranca.status === 'CONCLUIDA'

    if (pago) {
      // Garante que está marcado como pago no banco
      await supabase.from('pagamentos').update({ status: 'CONCLUIDA' }).eq('txid', txid)
      await supabase.from('palpites').update({ pago: true }).eq('txid_pix', txid)
    }

    return res.status(200).json({ status: cobranca.status, pago })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}
