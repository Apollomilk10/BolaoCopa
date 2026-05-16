import { useState } from 'react'

export default function Admin() {
  const [senha, setSenha] = useState('')
  const [logado, setLogado] = useState(false)
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(null)

  const SENHA_ADMIN = 'copa2026'

  const addLog = (msg, tipo = 'info') => {
    const hora = new Date().toLocaleTimeString('pt-BR')
    setLogs(l => [`[${hora}] ${msg}`, ...l])
  }

  const rodar = async (endpoint, label) => {
    setLoading(endpoint)
    addLog(`⏳ Rodando: ${label}...`)
    try {
      const res = await fetch(`/api/${endpoint}`, { method: 'POST' })
      const data = await res.json()
      if (res.ok) {
        addLog(`✅ ${label}: ${JSON.stringify(data)}`, 'ok')
      } else {
        addLog(`❌ Erro: ${data.error}`, 'erro')
      }
    } catch (err) {
      addLog(`❌ Erro: ${err.message}`, 'erro')
    } finally {
      setLoading(null)
    }
  }

  if (!logado) return (
    <div style={{ minHeight: '100vh', background: '#0A1A0F', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ background: '#162A1C', border: '1px solid #1E4028', borderRadius: 16, padding: 32, width: '100%', maxWidth: 360 }}>
        <div style={{ fontSize: 32, textAlign: 'center', marginBottom: 16 }}>🔐</div>
        <div style={{ fontWeight: 900, fontSize: 20, color: '#69F0AE', textAlign: 'center', marginBottom: 24, textTransform: 'uppercase', letterSpacing: 2 }}>Painel Admin</div>
        <input
          value={senha} onChange={e => setSenha(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && senha === SENHA_ADMIN && setLogado(true)}
          type="password" placeholder="Senha do admin"
          style={{ width: '100%', background: '#0F2318', border: '1px solid #1E4028', borderRadius: 10, padding: '13px 16px', fontSize: 16, color: '#E8F5E9', outline: 'none', marginBottom: 12 }}
        />
        <button onClick={() => senha === SENHA_ADMIN ? setLogado(true) : alert('Senha errada!')}
          style={{ width: '100%', background: 'linear-gradient(135deg,#007B33,#00C853)', color: 'white', fontWeight: 700, fontSize: 16, textTransform: 'uppercase', letterSpacing: 1.5, border: 'none', borderRadius: 12, padding: 14, cursor: 'pointer' }}>
          Entrar
        </button>
        <div style={{ textAlign: 'center', marginTop: 12, fontSize: 12, color: '#4CAF50' }}>Senha padrão: copa2026</div>
      </div>
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: '#0A1A0F', padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ maxWidth: 500, margin: '0 auto' }}>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <div>
            <div style={{ fontWeight: 900, fontSize: 22, color: '#69F0AE', textTransform: 'uppercase', letterSpacing: 2 }}>⚙️ Admin</div>
            <div style={{ fontSize: 12, color: '#81C784', marginTop: 2 }}>Bolão da Copa do Mundo 2026</div>
          </div>
          <a href="/" style={{ background: '#162A1C', border: '1px solid #1E4028', borderRadius: 20, padding: '6px 16px', fontSize: 12, fontWeight: 700, color: '#81C784', textDecoration: 'none' }}>← Voltar</a>
        </div>

        {/* Ações */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>

          <div style={{ background: '#162A1C', border: '1px solid #1E4028', borderRadius: 14, padding: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: '#E8F5E9', marginBottom: 4 }}>⚽ Sincronizar Jogos da Copa</div>
            <div style={{ fontSize: 12, color: '#81C784', marginBottom: 12 }}>Busca todos os jogos da Copa na API football-data.org e salva no banco</div>
            <button onClick={() => rodar('sincronizar-jogos', 'Sincronizar Jogos')} disabled={!!loading}
              style={{ background: 'linear-gradient(135deg,#007B33,#00C853)', color: 'white', fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: 1, border: 'none', borderRadius: 10, padding: '10px 20px', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading === 'sincronizar-jogos' ? 0.7 : 1 }}>
              {loading === 'sincronizar-jogos' ? '⏳ Sincronizando...' : '🔄 Sincronizar Agora'}
            </button>
          </div>

          <div style={{ background: '#162A1C', border: '1px solid #1E4028', borderRadius: 14, padding: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: '#E8F5E9', marginBottom: 4 }}>🏆 Calcular Pontuação</div>
            <div style={{ fontSize: 12, color: '#81C784', marginBottom: 12 }}>Atualiza pontos de todos os palpites com base nos jogos finalizados</div>
            <button onClick={() => rodar('calcular-pontos', 'Calcular Pontos')} disabled={!!loading}
              style={{ background: 'linear-gradient(135deg,#1565C0,#448AFF)', color: 'white', fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: 1, border: 'none', borderRadius: 10, padding: '10px 20px', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading === 'calcular-pontos' ? 0.7 : 1 }}>
              {loading === 'calcular-pontos' ? '⏳ Calculando...' : '📊 Calcular Pontos'}
            </button>
          </div>

          <div style={{ background: '#162A1C', border: '1px solid #1E4028', borderRadius: 14, padding: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: '#E8F5E9', marginBottom: 4 }}>🔄 Tudo de uma vez</div>
            <div style={{ fontSize: 12, color: '#81C784', marginBottom: 12 }}>Sincroniza jogos E calcula pontos em sequência</div>
            <button onClick={async () => {
              await rodar('sincronizar-jogos', 'Sincronizar Jogos')
              await rodar('calcular-pontos', 'Calcular Pontos')
            }} disabled={!!loading}
              style={{ background: 'linear-gradient(135deg,#6A1B9A,#AB47BC)', color: 'white', fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: 1, border: 'none', borderRadius: 10, padding: '10px 20px', cursor: loading ? 'not-allowed' : 'pointer', opacity: !!loading ? 0.7 : 1 }}>
              {!!loading ? '⏳ Rodando...' : '⚡ Atualizar Tudo'}
            </button>
          </div>

        </div>

        {/* Log */}
        {logs.length > 0 && (
          <div style={{ background: '#0F2318', border: '1px solid #1E4028', borderRadius: 14, padding: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 12, textTransform: 'uppercase', letterSpacing: 1.5, color: '#4CAF50', marginBottom: 10 }}>📋 Log</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {logs.map((log, i) => (
                <div key={i} style={{ fontFamily: 'monospace', fontSize: 12, color: log.includes('✅') ? '#69F0AE' : log.includes('❌') ? '#FF5252' : '#81C784', lineHeight: 1.5 }}>
                  {log}
                </div>
              ))}
            </div>
            <button onClick={() => setLogs([])} style={{ marginTop: 10, background: 'none', border: '1px solid #1E4028', borderRadius: 8, padding: '4px 12px', fontSize: 11, color: '#4CAF50', cursor: 'pointer' }}>
              Limpar log
            </button>
          </div>
        )}

        <div style={{ marginTop: 20, padding: 14, background: '#162A1C', border: '1px solid rgba(255,214,0,.15)', borderRadius: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: '#FFD600', marginBottom: 6 }}>💡 Dica</div>
          <div style={{ fontSize: 12, color: '#81C784', lineHeight: 1.6 }}>
            Rode <strong style={{color:'#69F0AE'}}>"Atualizar Tudo"</strong> uma vez por dia durante a Copa para manter jogos e ranking atualizados. A Copa do Mundo 2026 começa em <strong style={{color:'#FFD600'}}>junho de 2026</strong>.
          </div>
        </div>

      </div>
    </div>
  )
}
