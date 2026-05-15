import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
)

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  try {
    const body = req.body
    const pixArray = body?.pix || []

    for (const pix of pixArray) {
      const { txid, valor, horario } = pix

      if (!txid) continue

      // Atualiza pagamento
      await supabase
        .from('pagamentos')
        .update({ status: 'CONCLUIDA', pago_em: horario })
        .eq('txid', txid)

      // Marca palpite como pago
      await supabase
        .from('palpites')
        .update({ pago: true })
        .eq('txid_pix', txid)

      // Incrementa total_palpites do usuário
      const { data: palpite } = await supabase
        .from('palpites')
        .select('usuario_id')
        .eq('txid_pix', txid)
        .single()

      if (palpite?.usuario_id) {
        await supabase.rpc('incrementar_palpites', { uid: palpite.usuario_id })
      }

      console.log(`✅ Pix confirmado: ${txid} - R$ ${valor}`)
    }

    return res.status(200).json({ ok: true })
  } catch (err) {
    console.error('Webhook error:', err)
    return res.status(500).json({ error: err.message })
  }
}
