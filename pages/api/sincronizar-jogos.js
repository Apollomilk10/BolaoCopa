import { buscarJogosCopa, getBandeira } from '../../lib/football'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
)

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  try {
    const jogos = await buscarJogosCopa()

    if (!jogos.length) {
      return res.status(200).json({ message: 'Nenhum jogo encontrado na API', total: 0 })
    }

    const jogosFormatados = jogos.map(j => ({
      api_id: j.id,
      time_casa: j.homeTeam.name,
      time_fora: j.awayTeam.name,
      bandeira_casa: getBandeira(j.homeTeam.name),
      bandeira_fora: getBandeira(j.awayTeam.name),
      grupo: j.group || 'Fase Final',
      fase: j.stage,
      data_jogo: j.utcDate,
      gols_casa: j.score?.fullTime?.home ?? null,
      gols_fora: j.score?.fullTime?.away ?? null,
      status: j.status
    }))

    const { error } = await supabase
      .from('jogos')
      .upsert(jogosFormatados, { onConflict: 'api_id' })

    if (error) throw error

    return res.status(200).json({ message: 'Jogos sincronizados!', total: jogosFormatados.length })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: err.message })
  }
}
