import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
)

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  try {
    // Busca jogos finalizados
    const { data: jogos } = await supabase
      .from('jogos')
      .select('*')
      .eq('status', 'FINISHED')
      .not('gols_casa', 'is', null)

    let totalAtualizados = 0

    for (const jogo of jogos) {
      // Busca palpites pagos desse jogo
      const { data: palpites } = await supabase
        .from('palpites')
        .select('*')
        .eq('jogo_id', jogo.id)
        .eq('pago', true)

      for (const palpite of palpites) {
        let pontos = 0

        // Placar exato = 3 pontos
        if (palpite.gols_casa === jogo.gols_casa && palpite.gols_fora === jogo.gols_fora) {
          pontos = 3
        }
        // Acertou vencedor = 1 ponto
        else {
          const vencedorReal = jogo.gols_casa > jogo.gols_fora ? 'casa' : jogo.gols_fora > jogo.gols_casa ? 'fora' : 'empate'
          const vencedorPalpite = palpite.gols_casa > palpite.gols_fora ? 'casa' : palpite.gols_fora > palpite.gols_casa ? 'fora' : 'empate'
          if (vencedorReal === vencedorPalpite) pontos = 1
        }

        if (pontos !== palpite.pontos_ganhos) {
          await supabase
            .from('palpites')
            .update({ pontos_ganhos: pontos })
            .eq('id', palpite.id)

          // Atualiza pontos do usuário
          const diff = pontos - palpite.pontos_ganhos
          if (diff !== 0) {
            await supabase.rpc('atualizar_pontos', { uid: palpite.usuario_id, delta: diff })
          }

          totalAtualizados++
        }
      }
    }

    return res.status(200).json({ message: `${totalAtualizados} palpites atualizados` })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}
