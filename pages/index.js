import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import Head from 'next/head'

export default function Home() {
  const [tela, setTela] = useState('login') // login | app
  const [aba, setAba] = useState('jogos')
  const [usuario, setUsuario] = useState(null)
  const [jogos, setJogos] = useState([])
  const [palpites, setPalpites] = useState([])
  const [ranking, setRanking] = useState([])
  const [totalPremio, setTotalPremio] = useState(0)
  const [modalJogo, setModalJogo] = useState(null)
  const [score1, setScore1] = useState(0)
  const [score2, setScore2] = useState(0)
  const [pixData, setPixData] = useState(null)
  const [loadingPix, setLoadingPix] = useState(false)
  const [toast, setToast] = useState(null)
  const [verificandoPix, setVerificandoPix] = useState(false)

  // Login
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [loadingLogin, setLoadingLogin] = useState(false)

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3500)
  }

  const fazerLogin = async () => {
    if (!nome.trim() || !email.trim()) return
    setLoadingLogin(true)
    try {
      // Verifica se usuário já existe
      let { data: user } = await supabase
        .from('usuarios')
        .select('*')
        .eq('email', email.toLowerCase())
        .single()

      if (!user) {
        const { data: newUser, error } = await supabase
          .from('usuarios')
          .insert({ nome: nome.trim(), email: email.toLowerCase() })
          .select()
          .single()
        if (error) throw error
        user = newUser
      }

      setUsuario(user)
      setTela('app')
      carregarDados(user.id)
    } catch (err) {
      showToast('❌ Erro ao entrar: ' + err.message)
    } finally {
      setLoadingLogin(false)
    }
  }

  const carregarDados = useCallback(async (uid) => {
    // Jogos
    const { data: jogosData } = await supabase
      .from('jogos')
      .select('*')
      .order('data_jogo', { ascending: true })
    setJogos(jogosData || [])

    // Palpites do usuário
    const { data: palpitesData } = await supabase
      .from('palpites')
      .select('*, jogos(*)')
      .eq('usuario_id', uid)
      .order('criado_em', { ascending: false })
    setPalpites(palpitesData || [])

    // Ranking
    const { data: rankData } = await supabase
      .from('ranking')
      .select('*')
      .limit(20)
    setRanking(rankData || [])

    // Total prêmio = total de palpites pagos
    const { count } = await supabase
      .from('palpites')
      .select('*', { count: 'exact', head: true })
      .eq('pago', true)
    setTotalPremio(count || 0)
  }, [])

  const abrirModal = (jogo) => {
    setModalJogo(jogo)
    setScore1(0)
    setScore2(0)
    setPixData(null)
  }

  const gerarPix = async () => {
    if (!usuario || !modalJogo) return
    setLoadingPix(true)
    try {
      const res = await fetch('/api/criar-pix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          usuario_id: usuario.id,
          jogo_id: modalJogo.id,
          gols_casa: score1,
          gols_fora: score2
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setPixData(data)
    } catch (err) {
      showToast('❌ ' + err.message)
    } finally {
      setLoadingPix(false)
    }
  }

  const verificarPagamento = async () => {
    if (!pixData?.txid) return
    setVerificandoPix(true)
    try {
      const res = await fetch(`/api/verificar-pix?txid=${pixData.txid}`)
      const data = await res.json()
      if (data.pago) {
        showToast('🎉 Palpite confirmado! Boa sorte!')
        setModalJogo(null)
        setPixData(null)
        carregarDados(usuario.id)
      } else {
        showToast('⏳ Pagamento ainda não identificado. Tente novamente.')
      }
    } catch (err) {
      showToast('❌ Erro ao verificar: ' + err.message)
    } finally {
      setVerificandoPix(false)
    }
  }

  const temPalpite = (jogoId) => palpites.find(p => p.jogo_id === jogoId)

  const formatarData = (iso) => {
    const d = new Date(iso)
    return d.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  }

  const statusLabel = (status) => {
    if (status === 'IN_PLAY' || status === 'PAUSED') return 'AO VIVO'
    if (status === 'FINISHED') return 'ENCERRADO'
    return null
  }

  return (
    <>
      <Head>
        <title>Bolão da Copa do Mundo 2026</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
        <meta name="theme-color" content="#0A1A0F" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="manifest" href="/manifest.json" />
      </Head>

      <style jsx global>{`
        * { margin: 0; padding: 0; box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
        :root {
          --green: #00C853; --green-dark: #007B33; --green-light: #69F0AE;
          --gold: #FFD600; --bg: #0A1A0F; --bg2: #0F2318; --bg3: #142D1E;
          --card: #162A1C; --card2: #1C3525; --border: #1E4028;
          --text: #E8F5E9; --text2: #81C784; --text3: #4CAF50;
          --red: #FF5252; --blue: #448AFF;
        }
        html, body { height: 100%; background: var(--bg); color: var(--text); font-family: 'Segoe UI', system-ui, sans-serif; overflow: hidden; }
        input { font-family: inherit; }
        button { font-family: inherit; cursor: pointer; }
        @media (min-width: 421px) { body { display: flex; align-items: center; justify-content: center; background: #050f07; } }
      `}</style>

      {/* ── LOGIN ── */}
      {tela === 'login' && (
        <div style={{
          position: 'fixed', inset: 0, background: 'var(--bg)',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', padding: '40px 32px',
          maxWidth: 420, margin: '0 auto'
        }}>
          <div style={{ fontSize: 80, textAlign: 'center', marginBottom: 16, animation: 'bounce 2s infinite' }}>⚽</div>
          <div style={{ fontFamily: 'system-ui', fontWeight: 900, fontSize: 38, letterSpacing: 3, color: '#69F0AE', textAlign: 'center', lineHeight: 1.1, marginBottom: 6 }}>
            BOLÃO<br /><span style={{ color: 'var(--gold)' }}>DA COPA 2026</span>
          </div>
          <div style={{ fontSize: 14, color: 'var(--text2)', marginBottom: 40, textAlign: 'center' }}>
            Aposte R$1 por palpite e concorra ao prêmio!
          </div>

          <div style={{ width: '100%' }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1.5, color: 'var(--text2)', marginBottom: 6 }}>Seu nome</div>
            <input
              value={nome} onChange={e => setNome(e.target.value)}
              placeholder="Ex: João Silva"
              style={{ width: '100%', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, padding: '14px 16px', fontSize: 16, color: 'var(--text)', outline: 'none', marginBottom: 16 }}
            />
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1.5, color: 'var(--text2)', marginBottom: 6 }}>Seu e-mail</div>
            <input
              value={email} onChange={e => setEmail(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && fazerLogin()}
              placeholder="joao@email.com" type="email"
              style={{ width: '100%', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, padding: '14px 16px', fontSize: 16, color: 'var(--text)', outline: 'none', marginBottom: 20 }}
            />
            <button
              onClick={fazerLogin} disabled={loadingLogin}
              style={{ width: '100%', background: 'linear-gradient(135deg,#007B33,#00C853)', color: 'white', fontWeight: 700, fontSize: 17, textTransform: 'uppercase', letterSpacing: 2, border: 'none', borderRadius: 14, padding: 16, boxShadow: '0 4px 24px rgba(0,200,83,.35)', opacity: loadingLogin ? 0.7 : 1 }}
            >
              {loadingLogin ? 'Entrando...' : 'Entrar no Bolão →'}
            </button>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text3)', textAlign: 'center', marginTop: 20, lineHeight: 1.6 }}>
            R$1 por palpite via Pix • Bolão entre amigos
          </div>
          <style>{`@keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-12px)} }`}</style>
        </div>
      )}

      {/* ── APP ── */}
      {tela === 'app' && (
        <div style={{ width: '100%', maxWidth: 420, height: '100dvh', display: 'flex', flexDirection: 'column', position: 'relative', background: 'var(--bg)', overflow: 'hidden' }}>

          {/* Header */}
          <div style={{ background: 'var(--bg2)', padding: '10px 20px 14px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ fontWeight: 900, fontSize: 22, letterSpacing: 2, color: '#69F0AE' }}>
                ⚽ BOLÃO <span style={{ color: 'var(--gold)' }}>COPA</span>
              </div>
              <div style={{ background: 'var(--card2)', border: '1px solid var(--border)', borderRadius: 20, padding: '6px 14px', fontSize: 12, fontWeight: 700, color: 'var(--gold)' }}>
                👤 {usuario?.nome?.split(' ')[0]}
              </div>
            </div>
            <div style={{ background: 'linear-gradient(135deg,#1a3a20,#0d2810)', border: '1px solid rgba(255,214,0,.25)', borderRadius: 12, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text2)' }}>💰 Prêmio acumulado</div>
                <div style={{ fontWeight: 900, fontSize: 28, color: 'var(--gold)', textShadow: '0 0 20px rgba(255,214,0,.4)' }}>R$ {totalPremio},00</div>
                <div style={{ fontSize: 11, color: 'var(--text2)' }}>{totalPremio} palpites no bolão</div>
              </div>
              <div style={{ fontSize: 36, filter: 'drop-shadow(0 0 8px rgba(255,214,0,.5))' }}>🏆</div>
            </div>
          </div>

          {/* Nav Tabs */}
          <div style={{ display: 'flex', background: 'var(--bg2)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
            {[['jogos','⚽','Jogos'],['meusbets','🎯','Meus Bets'],['ranking','🏆','Ranking']].map(([id, icon, label]) => (
              <button key={id} onClick={() => setAba(id)} style={{
                flex: 1, padding: '10px 0', background: 'none', border: 'none', color: aba === id ? '#69F0AE' : 'var(--text2)',
                borderBottom: aba === id ? '2px solid var(--green)' : '2px solid transparent',
                fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.8, cursor: 'pointer'
              }}>
                <div style={{ fontSize: 18 }}>{icon}</div>
                {label}
              </button>
            ))}
          </div>

          {/* Scroll Area */}
          <div style={{ flex: 1, overflowY: 'auto', WebkitOverflowScrolling: 'touch', paddingBottom: 20 }}>

            {/* ── JOGOS ── */}
            {aba === 'jogos' && (
              <div>
                {jogos.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text2)' }}>
                    <div style={{ fontSize: 48, marginBottom: 12 }}>⚽</div>
                    <div style={{ fontWeight: 700, marginBottom: 8 }}>Nenhum jogo disponível</div>
                    <div style={{ fontSize: 13 }}>Os jogos serão sincronizados automaticamente</div>
                  </div>
                )}

                {jogos.filter(j => j.status === 'IN_PLAY' || j.status === 'PAUSED').length > 0 && (
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--text3)', padding: '16px 20px 8px' }}>🔴 Ao Vivo</div>
                )}

                {jogos.map(jogo => {
                  const meuPalpite = temPalpite(jogo.id)
                  const live = jogo.status === 'IN_PLAY' || jogo.status === 'PAUSED'
                  const finished = jogo.status === 'FINISHED'
                  return (
                    <div key={jogo.id} onClick={() => !finished && !meuPalpite && abrirModal(jogo)}
                      style={{ margin: '0 16px 10px', background: 'var(--card)', border: `1px solid ${meuPalpite ? 'rgba(0,200,83,.4)' : live ? 'rgba(255,82,82,.4)' : 'var(--border)'}`, borderRadius: 14, overflow: 'hidden', cursor: finished || meuPalpite ? 'default' : 'pointer' }}>
                      <div style={{ background: 'var(--card2)', padding: '7px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10, fontWeight: 600, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: 0.8 }}>
                        <span>{jogo.fase || 'Fase de Grupos'} · {jogo.grupo || ''}</span>
                        {live && <span style={{ background: 'var(--red)', color: 'white', fontSize: 9, fontWeight: 700, padding: '2px 7px', borderRadius: 10, letterSpacing: 1 }}>⬤ AO VIVO</span>}
                        {meuPalpite && !live && <span style={{ background: 'rgba(0,200,83,.15)', color: 'var(--green)', fontSize: 9, fontWeight: 700, padding: '2px 7px', borderRadius: 10 }}>✓ Apostado</span>}
                        {finished && !meuPalpite && <span style={{ color: 'var(--text2)', fontSize: 10 }}>ENCERRADO</span>}
                      </div>
                      <div style={{ padding: '14px 16px', display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 10 }}>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: 34 }}>{jogo.bandeira_casa || '🏳️'}</div>
                          <div style={{ fontWeight: 700, fontSize: 14, textTransform: 'uppercase', marginTop: 4 }}>{jogo.time_casa}</div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          {live || finished
                            ? <div style={{ fontWeight: 900, fontSize: 26, color: live ? 'var(--red)' : 'var(--text)', letterSpacing: 3 }}>{jogo.gols_casa ?? '?'} · {jogo.gols_fora ?? '?'}</div>
                            : <div>
                              <div style={{ fontWeight: 900, fontSize: 16, color: 'var(--text3)', letterSpacing: 2 }}>VS</div>
                              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--gold)', marginTop: 2 }}>{formatarData(jogo.data_jogo)}</div>
                            </div>
                          }
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: 34 }}>{jogo.bandeira_fora || '🏳️'}</div>
                          <div style={{ fontWeight: 700, fontSize: 14, textTransform: 'uppercase', marginTop: 4 }}>{jogo.time_fora}</div>
                        </div>
                      </div>
                      {meuPalpite && (
                        <div style={{ background: 'rgba(0,200,83,.08)', borderTop: '1px solid rgba(0,200,83,.15)', padding: '7px 16px', fontSize: 11, color: 'var(--green)' }}>
                          🎯 Seu palpite: {jogo.time_casa} {meuPalpite.gols_casa} × {meuPalpite.gols_fora} {jogo.time_fora}
                          {meuPalpite.pontos_ganhos > 0 && ` · +${meuPalpite.pontos_ganhos} pts`}
                        </div>
                      )}
                      {!meuPalpite && !finished && (
                        <div style={{ background: 'var(--bg2)', borderTop: '1px solid var(--border)', padding: '8px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 11, color: 'var(--text2)' }}>👥 Toque para apostar</span>
                          <span style={{ background: 'linear-gradient(135deg,#007B33,#00C853)', color: 'white', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', borderRadius: 20, padding: '5px 14px' }}>Apostar R$1</span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {/* ── MEUS BETS ── */}
            {aba === 'meusbets' && (
              <div style={{ padding: '12px 16px' }}>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--text3)', marginBottom: 12 }}>🎯 Meus palpites</div>
                {palpites.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text2)' }}>
                    <div style={{ fontSize: 48, marginBottom: 12 }}>🎯</div>
                    <div style={{ fontWeight: 700 }}>Nenhum palpite ainda</div>
                    <div style={{ fontSize: 13, marginTop: 6 }}>Vá em Jogos e faça seu primeiro palpite!</div>
                  </div>
                )}
                {palpites.map(p => (
                  <div key={p.id} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, marginBottom: 10, overflow: 'hidden' }}>
                    <div style={{ background: 'var(--card2)', padding: '8px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.8, color: 'var(--text2)' }}>
                      <span>{p.jogos?.time_casa} × {p.jogos?.time_fora}</span>
                      <span style={{ background: p.pago ? 'rgba(0,200,83,.15)' : 'rgba(255,214,0,.15)', color: p.pago ? 'var(--green)' : 'var(--gold)', fontSize: 9, fontWeight: 700, padding: '2px 8px', borderRadius: 10 }}>
                        {p.pago ? (p.pontos_ganhos > 0 ? `+${p.pontos_ganhos} PTS` : 'Pago') : '⏳ Aguardando Pix'}
                      </span>
                    </div>
                    <div style={{ padding: '14px 16px', display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 10 }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: 28 }}>{p.jogos?.bandeira_casa || '🏳️'}</div>
                        <div style={{ fontWeight: 700, fontSize: 12, textTransform: 'uppercase', marginTop: 3 }}>{p.jogos?.time_casa}</div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontWeight: 900, fontSize: 30, color: '#69F0AE', letterSpacing: 4 }}>{p.gols_casa} × {p.gols_fora}</div>
                        <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text3)' }}>Seu palpite</div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: 28 }}>{p.jogos?.bandeira_fora || '🏳️'}</div>
                        <div style={{ fontWeight: 700, fontSize: 12, textTransform: 'uppercase', marginTop: 3 }}>{p.jogos?.time_fora}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* ── RANKING ── */}
            {aba === 'ranking' && (
              <div>
                <div style={{ margin: '16px 16px 0', background: 'linear-gradient(135deg,#1a3a20,#0d2810)', border: '1px solid rgba(255,214,0,.2)', borderRadius: 14, padding: 16, textAlign: 'center' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--text2)', marginBottom: 4 }}>🏆 PRÊMIO TOTAL</div>
                  <div style={{ fontWeight: 900, fontSize: 38, color: 'var(--gold)', textShadow: '0 0 20px rgba(255,214,0,.3)' }}>R$ {totalPremio},00</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>Vai pro 1º colocado ao final da Copa</div>
                </div>
                <div style={{ padding: '12px 16px' }}>
                  {ranking.map((r, i) => {
                    const medals = ['🥇','🥈','🥉']
                    const isMe = r.id === usuario?.id
                    return (
                      <div key={r.id} style={{
                        display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
                        background: isMe ? 'rgba(0,200,83,.06)' : 'var(--card)',
                        border: `1px solid ${isMe ? 'rgba(0,200,83,.4)' : i < 3 ? 'rgba(255,214,0,.2)' : 'var(--border)'}`,
                        borderRadius: 12, marginBottom: 8, position: 'relative'
                      }}>
                        <div style={{ fontWeight: 900, fontSize: 20, minWidth: 28, textAlign: 'center', color: i < 3 ? 'var(--gold)' : 'var(--text2)' }}>
                          {medals[i] || r.posicao}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 700, fontSize: 14 }}>{r.nome}</div>
                          <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 1 }}>{r.total_palpites} palpites · {r.acertos_exatos || 0} exatos</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 900, fontSize: 24, color: '#69F0AE', lineHeight: 1 }}>{r.pontos}</div>
                          <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text2)' }}>pontos</div>
                        </div>
                        {isMe && <div style={{ position: 'absolute', top: 6, right: 8, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--green)' }}>VOCÊ</div>}
                      </div>
                    )
                  })}
                  {ranking.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text2)' }}>
                      <div style={{ fontSize: 48, marginBottom: 12 }}>🏆</div>
                      <div style={{ fontWeight: 700 }}>Ranking vazio</div>
                      <div style={{ fontSize: 13, marginTop: 6 }}>Seja o primeiro a apostar!</div>
                    </div>
                  )}
                  <div style={{ textAlign: 'center', padding: '8px 0 4px', fontSize: 11, color: 'var(--text3)' }}>
                    🏅 Placar exato = 3 pts · Acertou vencedor = 1 pt
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── MODAL PALPITE ── */}
      {modalJogo && (
        <div onClick={e => e.target === e.currentTarget && setModalJogo(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.75)', zIndex: 100, display: 'flex', alignItems: 'flex-end', backdropFilter: 'blur(4px)' }}>
          <div style={{ background: 'var(--bg2)', borderRadius: '24px 24px 0 0', border: '1px solid var(--border)', borderBottom: 'none', width: '100%', maxWidth: 420, margin: '0 auto', paddingBottom: 40 }}>
            <div style={{ width: 36, height: 4, background: 'var(--border)', borderRadius: 2, margin: '12px auto 0' }} />

            {!pixData ? (
              <>
                <div style={{ fontWeight: 900, fontSize: 20, letterSpacing: 2, padding: '16px 24px 4px', textTransform: 'uppercase' }}>Fazer Palpite</div>
                <div style={{ padding: '12px 24px 16px', display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 10, borderBottom: '1px solid var(--border)' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 42 }}>{modalJogo.bandeira_casa || '🏳️'}</div>
                    <div style={{ fontWeight: 700, fontSize: 14, textTransform: 'uppercase', marginTop: 4 }}>{modalJogo.time_casa}</div>
                  </div>
                  <div style={{ fontWeight: 900, fontSize: 18, color: 'var(--text2)', letterSpacing: 2 }}>VS</div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 42 }}>{modalJogo.bandeira_fora || '🏳️'}</div>
                    <div style={{ fontWeight: 700, fontSize: 14, textTransform: 'uppercase', marginTop: 4 }}>{modalJogo.time_fora}</div>
                  </div>
                </div>

                <div style={{ padding: '20px 24px' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1.5, color: 'var(--text2)', marginBottom: 16, textAlign: 'center' }}>⚽ Qual vai ser o placar?</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 12 }}>
                    {[[score1, setScore1, modalJogo.time_casa], [score2, setScore2, modalJogo.time_fora]].map(([val, setter, nome], idx) => (
                      <div key={idx} style={{ textAlign: 'center' }}>
                        {idx === 1 && <div style={{ fontWeight: 900, fontSize: 22, color: 'var(--text3)', gridColumn: 'auto' }}>×</div>}
                        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text2)', textTransform: 'uppercase', marginBottom: 8 }}>{nome}</div>
                        <button onClick={() => setter(v => v + 1)} style={{ width: 44, height: 44, borderRadius: '50%', border: '1.5px solid var(--green)', background: 'var(--green-dark)', color: 'white', fontSize: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 6px' }}>+</button>
                        <div style={{ fontWeight: 900, fontSize: 52, color: 'var(--text)', lineHeight: 1 }}>{val}</div>
                        <button onClick={() => setter(v => Math.max(0, v - 1))} style={{ width: 44, height: 44, borderRadius: '50%', border: '1.5px solid var(--border)', background: 'var(--card)', color: 'var(--text)', fontSize: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '6px auto 0' }}>−</button>
                      </div>
                    ))}
                    <div style={{ fontWeight: 900, fontSize: 22, color: 'var(--text3)', textAlign: 'center' }}>×</div>
                  </div>
                </div>

                <button onClick={gerarPix} disabled={loadingPix}
                  style={{ display: 'block', width: 'calc(100% - 48px)', margin: '0 24px', background: 'linear-gradient(135deg,#007B33,#00C853)', color: 'white', fontWeight: 700, fontSize: 17, textTransform: 'uppercase', letterSpacing: 1.5, border: 'none', borderRadius: 14, padding: 15, boxShadow: '0 4px 20px rgba(0,200,83,.3)', opacity: loadingPix ? 0.7 : 1 }}>
                  {loadingPix ? 'Gerando Pix...' : '⚡ Gerar Pix R$1,00'}
                </button>
              </>
            ) : (
              <>
                <div style={{ fontWeight: 900, fontSize: 20, letterSpacing: 2, padding: '16px 24px 16px', textTransform: 'uppercase' }}>⚡ Pagar via Pix</div>
                <div style={{ margin: '0 24px', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, padding: 16 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text2)', marginBottom: 12 }}>QR Code — R$ 1,00</div>
                  {pixData.qrcode_imagem ? (
                    <img src={`data:image/png;base64,${pixData.qrcode_imagem}`} alt="QR Code Pix" style={{ width: 160, height: 160, display: 'block', margin: '0 auto 12px', borderRadius: 8, background: 'white', padding: 4 }} />
                  ) : (
                    <div style={{ width: 160, height: 160, background: 'white', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', color: '#333', fontSize: 12, textAlign: 'center', padding: 8 }}>QR Code gerado</div>
                  )}
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text2)', marginBottom: 6 }}>Ou copie o código:</div>
                  <div onClick={() => { navigator.clipboard?.writeText(pixData.qrcode); showToast('📋 Código copiado!') }}
                    style={{ background: 'rgba(255,214,0,.08)', border: '1px solid rgba(255,214,0,.2)', borderRadius: 8, padding: '8px 12px', fontSize: 11, color: 'var(--gold)', wordBreak: 'break-all', cursor: 'pointer' }}>
                    {pixData.qrcode?.substring(0, 60)}...
                  </div>
                  <div style={{ fontWeight: 900, fontSize: 30, color: 'var(--green)', textAlign: 'center', letterSpacing: 2, marginTop: 12 }}>R$ 1,00</div>
                </div>
                <button onClick={verificarPagamento} disabled={verificandoPix}
                  style={{ display: 'block', width: 'calc(100% - 48px)', margin: '16px 24px 0', background: 'linear-gradient(135deg,#007B33,#00C853)', color: 'white', fontWeight: 700, fontSize: 16, textTransform: 'uppercase', letterSpacing: 1.5, border: 'none', borderRadius: 14, padding: 15, boxShadow: '0 4px 20px rgba(0,200,83,.3)', opacity: verificandoPix ? 0.7 : 1 }}>
                  {verificandoPix ? 'Verificando...' : '✅ Já paguei — Confirmar'}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div style={{ position: 'fixed', top: 20, left: '50%', transform: 'translateX(-50%)', background: 'var(--green-dark)', color: 'white', fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: 1, padding: '12px 24px', borderRadius: 40, border: '1px solid var(--green)', zIndex: 999, whiteSpace: 'nowrap' }}>
          {toast}
        </div>
      )}
    </>
  )
}
