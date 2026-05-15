import { criarCobrancaPix, gerarQRCode } from '../../lib/efibank'
import { createClient } from '@supabase/supabase-js'
import { randomBytes } from 'crypto'

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
)

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { usuario_id, jogo_id, gols_casa, gols_fora } = req.body

  if (!usuario_id || !jogo_id || gols_casa === undefined || gols_fora === undefined) {
    return res.status(400).json({ error: 'Dados incompletos' })
  }

  try {
    // Verifica se já apostou nesse jogo
    const { data: existing } = await supabase
      .from('palpites')
      .select('id')
      .eq('usuario_id', usuario_id)
      .eq('jogo_id', jogo_id)
      .single()

    if (existing) {
      return res.status(400).json({ error: 'Você já apostou nesse jogo!' })
    }

    // Busca o jogo
    const { data: jogo } = await supabase
      .from('jogos')
      .select('*')
      .eq('id', jogo_id)
      .single()

    if (!jogo) return res.status(404).json({ error: 'Jogo não encontrado' })

    // Gera txid único (32 chars alfanumérico)
    const txid = randomBytes(16).toString('hex')

    // Cria palpite (sem pago ainda)
    const { data: palpite, error: palpiteError } = await supabase
      .from('palpites')
      .insert({
        usuario_id,
        jogo_id,
        gols_casa,
        gols_fora,
        pago: false,
        txid_pix: txid
      })
      .select()
      .single()

    if (palpiteError) throw palpiteError

    // Cria cobrança Pix no EfiBank
    const descricao = `Bolão Copa - ${jogo.time_casa} x ${jogo.time_fora}`
    const cobranca = await criarCobrancaPix(txid, '1.00', descricao)

    if (!cobranca.loc?.id) {
      throw new Error('Erro ao criar cobrança Pix: ' + JSON.stringify(cobranca))
    }

    // Gera QR Code
    const qr = await gerarQRCode(cobranca.loc.id)

    // Salva pagamento
    await supabase.from('pagamentos').insert({
      palpite_id: palpite.id,
      usuario_id,
      txid,
      valor: 1.00,
      status: 'ATIVA',
      qrcode: qr.qrcode,
      qrcode_imagem: qr.imagemQrcode
    })

    return res.status(200).json({
      palpite_id: palpite.id,
      txid,
      qrcode: qr.qrcode,
      qrcode_imagem: qr.imagemQrcode,
      valor: '1.00'
    })
  } catch (err) {
    console.error('Erro criar pix:', err)
    return res.status(500).json({ error: err.message })
  }
}
