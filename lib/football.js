const API_KEY = process.env.FOOTBALL_API_KEY
const BASE_URL = process.env.FOOTBALL_API_URL || 'https://api.football-data.org/v4'

const headers = { 'X-Auth-Token': API_KEY }

// Copa do Mundo 2026 = código WC
// Enquanto não começa, usa competições disponíveis no plano grátis
export async function buscarJogosCopa() {
  try {
    const res = await fetch(`${BASE_URL}/competitions/WC/matches?status=SCHEDULED,LIVE,IN_PLAY,PAUSED,FINISHED`, { headers })
    if (!res.ok) throw new Error(`API error: ${res.status}`)
    const data = await res.json()
    return data.matches || []
  } catch (e) {
    console.error('Erro ao buscar jogos Copa:', e)
    return []
  }
}

export async function buscarJogosAoVivo() {
  try {
    const res = await fetch(`${BASE_URL}/competitions/WC/matches?status=IN_PLAY,PAUSED`, { headers })
    const data = await res.json()
    return data.matches || []
  } catch (e) {
    return []
  }
}

export async function buscarJogosPorData(dataInicio, dataFim) {
  try {
    const res = await fetch(
      `${BASE_URL}/competitions/WC/matches?dateFrom=${dataInicio}&dateTo=${dataFim}`,
      { headers }
    )
    const data = await res.json()
    return data.matches || []
  } catch (e) {
    return []
  }
}

// Mapeia bandeiras por código de país
export const BANDEIRAS = {
  'Brazil': '🇧🇷', 'Argentina': '🇦🇷', 'France': '🇫🇷',
  'England': '🏴󠁧󠁢󠁥󠁮󠁧󠁿', 'Germany': '🇩🇪', 'Spain': '🇪🇸',
  'Portugal': '🇵🇹', 'Netherlands': '🇳🇱', 'Italy': '🇮🇹',
  'USA': '🇺🇸', 'Mexico': '🇲🇽', 'Uruguay': '🇺🇾',
  'Colombia': '🇨🇴', 'Chile': '🇨🇱', 'Japan': '🇯🇵',
  'South Korea': '🇰🇷', 'Morocco': '🇲🇦', 'Senegal': '🇸🇳',
  'Croatia': '🇭🇷', 'Serbia': '🇷🇸', 'Switzerland': '🇨🇭',
  'Belgium': '🇧🇪', 'Poland': '🇵🇱', 'Denmark': '🇩🇰',
  'Canada': '🇨🇦', 'Ecuador': '🇪🇨', 'Qatar': '🇶🇦',
  'Cameroon': '🇨🇲', 'Ghana': '🇬🇭', 'Tunisia': '🇹🇳',
  'Australia': '🇦🇺', 'Iran': '🇮🇷', 'Saudi Arabia': '🇸🇦',
  'Costa Rica': '🇨🇷', 'Wales': '🏴󠁧󠁢󠁷󠁬󠁳󠁿'
}

export function getBandeira(nomeTime) {
  return BANDEIRAS[nomeTime] || '🏳️'
}
