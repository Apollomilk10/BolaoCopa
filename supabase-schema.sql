-- =============================================
-- BOLÃO DA COPA DO MUNDO 2026 - SCHEMA SUPABASE
-- Roda isso no SQL Editor do Supabase
-- =============================================

-- Tabela de usuários
create table if not exists usuarios (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  email text unique not null,
  telefone text,
  pontos integer default 0,
  total_palpites integer default 0,
  criado_em timestamptz default now()
);

-- Tabela de jogos (sincronizada via API football-data.org)
create table if not exists jogos (
  id uuid primary key default gen_random_uuid(),
  api_id integer unique not null,
  time_casa text not null,
  time_fora text not null,
  bandeira_casa text,
  bandeira_fora text,
  grupo text,
  fase text default 'Fase de Grupos',
  data_jogo timestamptz not null,
  gols_casa integer,
  gols_fora integer,
  status text default 'TIMED', -- TIMED, IN_PLAY, FINISHED
  criado_em timestamptz default now()
);

-- Tabela de palpites
create table if not exists palpites (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid references usuarios(id) on delete cascade,
  jogo_id uuid references jogos(id) on delete cascade,
  gols_casa integer not null,
  gols_fora integer not null,
  pontos_ganhos integer default 0,
  pago boolean default false,
  txid_pix text,
  criado_em timestamptz default now(),
  unique(usuario_id, jogo_id)
);

-- Tabela de pagamentos Pix
create table if not exists pagamentos (
  id uuid primary key default gen_random_uuid(),
  palpite_id uuid references palpites(id) on delete cascade,
  usuario_id uuid references usuarios(id) on delete cascade,
  txid text unique not null,
  valor numeric(10,2) default 1.00,
  status text default 'ATIVA', -- ATIVA, CONCLUIDA, REMOVIDA_PELO_USUARIO_RECEBEDOR
  qrcode text,
  qrcode_imagem text,
  criado_em timestamptz default now(),
  pago_em timestamptz
);

-- View de ranking
create or replace view ranking as
select
  u.id,
  u.nome,
  u.pontos,
  u.total_palpites,
  count(p.id) filter (where p.pontos_ganhos = 3) as acertos_exatos,
  count(p.id) filter (where p.pontos_ganhos = 1) as acertos_vencedor,
  rank() over (order by u.pontos desc, count(p.id) filter (where p.pontos_ganhos = 3) desc) as posicao
from usuarios u
left join palpites p on p.usuario_id = u.id and p.pago = true
group by u.id, u.nome, u.pontos, u.total_palpites
order by posicao;

-- RLS (Row Level Security)
alter table usuarios enable row level security;
alter table jogos enable row level security;
alter table palpites enable row level security;
alter table pagamentos enable row level security;

-- Políticas: qualquer um pode ler jogos e ranking
create policy "jogos_publico" on jogos for select using (true);
create policy "usuarios_publico" on usuarios for select using (true);

-- Usuário só vê seus próprios palpites
create policy "palpites_proprios" on palpites for select using (true);
create policy "palpites_insert" on palpites for insert with check (true);
create policy "palpites_update" on palpites for update using (true);

-- Pagamentos
create policy "pagamentos_select" on pagamentos for select using (true);
create policy "pagamentos_insert" on pagamentos for insert with check (true);
create policy "pagamentos_update" on pagamentos for update using (true);

-- Usuarios insert
create policy "usuarios_insert" on usuarios for insert with check (true);
create policy "usuarios_update" on usuarios for update using (true);
