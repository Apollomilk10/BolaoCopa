# ⚽ Bolão da Copa do Mundo 2026

App web PWA para bolão com palpites de R$1 via Pix automático.

---

## 🚀 COMO SUBIR NA VERCEL (passo a passo)

### PASSO 1 — Rodar o SQL no Supabase

1. Acesse **supabase.com** → seu projeto
2. No menu lateral clique em **"SQL Editor"**
3. Clique em **"New query"**
4. Copie todo o conteúdo do arquivo `supabase-schema.sql`
5. Cole no editor e clique em **"Run"**
6. Deve aparecer "Success" ✅

Também rode essa função auxiliar:
```sql
create or replace function incrementar_palpites(uid uuid)
returns void language plpgsql as $$
begin
  update usuarios set total_palpites = total_palpites + 1 where id = uid;
end;
$$;

create or replace function atualizar_pontos(uid uuid, delta integer)
returns void language plpgsql as $$
begin
  update usuarios set pontos = pontos + delta where id = uid;
end;
$$;
```

---

### PASSO 2 — Subir o código no GitHub

1. Acesse **github.com** e crie uma conta se não tiver
2. Clique em **"New repository"**
3. Nome: `bolao-copa`
4. Clique em **"Create repository"**
5. Siga as instruções para fazer upload dos arquivos
   - Ou use o botão **"uploading an existing file"** e arraste todos os arquivos desta pasta

---

### PASSO 3 — Deploy na Vercel

1. Acesse **vercel.com** e entre com sua conta GitHub
2. Clique em **"Add New Project"**
3. Selecione o repositório `bolao-copa`
4. Clique em **"Environment Variables"** e adicione TODAS as variáveis abaixo:

```
NEXT_PUBLIC_SUPABASE_URL=https://nqqqiiuadwuwearuxlcd.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_ZdrUE8L_D1axalEFl9BRww_k8rUiChY
SUPABASE_URL=https://nqqqiiuadwuwearuxlcd.supabase.co
SUPABASE_KEY=sb_publishable_ZdrUE8L_D1axalEFl9BRww_k8rUiChY
FOOTBALL_API_KEY=5eaa769d33404944a02300ec68901cbc
FOOTBALL_API_URL=https://api.football-data.org/v4
EFIBANK_CLIENT_ID=Client_Id_696808b2e527f9ee3aa20bbaf2e1e3b582805074
EFIBANK_CLIENT_SECRET=Client_Secret_02bfcb8f6c148fac30b4067654d34aaee94ba6e1
EFIBANK_PIX_KEY=a4e68dc2-e8fa-4f6f-814c-0a4bc6c068f7
EFIBANK_SANDBOX=false
NEXT_PUBLIC_APP_NAME=Bolão da Copa do Mundo 2026
```

5. Clique em **"Deploy"** 🚀

---

### PASSO 4 — Configurar webhook do EfiBank

Após o deploy, sua URL será algo como `https://bolao-copa.vercel.app`

No EfiBank (dev.efipay.com.br):
1. Vá em **API → Webhooks**
2. Adicione o webhook: `https://SEU-DOMINIO.vercel.app/api/webhook-pix`
3. Salve

---

### PASSO 5 — Sincronizar os jogos

Após o deploy, acesse:
```
https://SEU-DOMINIO.vercel.app/api/sincronizar-jogos
```
(método POST — use o Postman ou um fetch no console do navegador)

Ou adicione um cron job na Vercel para sincronizar automaticamente.

---

## 📊 Sistema de pontuação

| Acerto | Pontos |
|--------|--------|
| Placar exato | 3 pts |
| Acertou o vencedor | 1 pt |
| Errou | 0 pts |

O prêmio total = número de palpites pagos em R$

---

## 🔧 Estrutura do projeto

```
bolao-copa/
├── pages/
│   ├── index.js          ← App principal (PWA)
│   └── api/
│       ├── criar-pix.js          ← Gera cobrança Pix EfiBank
│       ├── verificar-pix.js      ← Consulta status do pagamento
│       ├── webhook-pix.js        ← Recebe confirmação automática
│       ├── sincronizar-jogos.js  ← Sincroniza jogos da Copa
│       └── calcular-pontos.js    ← Calcula pontuação
├── lib/
│   ├── supabase.js    ← Cliente Supabase
│   ├── efibank.js     ← API Pix EfiBank
│   └── football.js   ← API football-data.org
├── supabase-schema.sql   ← Rode isso no Supabase primeiro!
├── .env.local            ← Variáveis de ambiente (não sobe pro GitHub!)
└── producao-918316-PagamentoBolao.p12  ← Certificado EfiBank
```
