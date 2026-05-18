# Checklist de Produção

## 1. Variáveis de Ambiente

O backend valida automaticamente ao subir (`config/validateEnv.js`).
Variáveis obrigatórias — ausentes em produção causam `process.exit(1)`:

```
JWT_SECRET              DB_HOST       DB_NAME
JWT_REFRESH_SECRET      DB_PORT       DB_USER
                        DB_PASSWORD
```

Copie e preencha todas as variáveis:
```bash
cp backend/.env.example backend/.env
```

---

## 2. JWT_SECRET

Gere secrets fortes (mínimo 32 bytes):

```bash
# Linux/Mac
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# Windows PowerShell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

O `validateEnv.js` bloqueia o boot em produção se detectar os valores padrão do `.env.example`.

---

## 3. CORS

`CORS_ORIGIN` suporta múltiplas origens separadas por vírgula:

```env
CORS_ORIGIN=https://meuapp.com,https://app.meuapp.com
```

Nunca deixe `localhost` em produção — o `validateEnv.js` emite warning.

---

## 4. Logs Estruturados

Winston está configurado em `config/logger.js`:
- **Dev**: formato colorido no console
- **Produção**: JSON no console — redirecione para um agregador:

```bash
# Com PM2
pm2 start backend/server.js --name erp-backend --log ./logs/app.log

# Com Docker (opcional no futuro)
docker logs erp-backend | logstash ...
```

Cada request carrega um `x-request-id` no header — rastreável nos logs.

---

## 5. Backup de Banco de Dados

Script disponível em `backend/scripts/backup.ps1`:

```powershell
# Backup manual
cd backend
.\scripts\backup.ps1

# Backup agendado via Agendador de Tarefas do Windows
# Ação: powershell -File "C:\caminho\backend\scripts\backup.ps1"
# Gatilho: diário às 03:00
```

O script:
- Cria dump `.sql.gz` com timestamp em `backend/backups/`
- Mantém apenas os 7 backups mais recentes
- Lê credenciais do `.env` automaticamente

**Para restaurar:**
```powershell
$env:PGPASSWORD = "sua_senha"
gzip -d erp_backup_20260516_030000.sql.gz
psql -h localhost -U postgres -d erp_db -f erp_backup_20260516_030000.sql
```

---

## 6. Certificado SSL/TLS

### Opção A — Nginx como reverse proxy (recomendado)

```nginx
server {
    listen 443 ssl;
    server_name meuapp.com;

    ssl_certificate     /etc/letsencrypt/live/meuapp.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/meuapp.com/privkey.pem;

    location /api {
        proxy_pass http://localhost:3000;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Request-ID $request_id;
    }

    location / {
        proxy_pass http://localhost:5173;
    }
}

# Redireciona HTTP → HTTPS
server {
    listen 80;
    server_name meuapp.com;
    return 301 https://$host$request_uri;
}
```

Certificado gratuito com Let's Encrypt:
```bash
certbot --nginx -d meuapp.com
```

### Opção B — SSL direto no Node (não recomendado para produção)

```js
const https = require('https');
const fs = require('fs');
https.createServer({
  key:  fs.readFileSync('privkey.pem'),
  cert: fs.readFileSync('fullchain.pem'),
}, app).listen(443);
```

---

## 7. Monitoramento

### Health check

O endpoint `/health` verifica BD e Redis e retorna:
- `200 OK` — tudo saudável
- `503 DEGRADED` — banco de dados inacessível

```bash
curl https://meuapp.com/health
```

### Uptime monitoring (gratuito)

Configure [UptimeRobot](https://uptimerobot.com) ou [BetterUptime](https://betterstack.com/uptime):
- URL: `https://meuapp.com/health`
- Intervalo: 5 minutos
- Alerta: e-mail / Slack quando status != 200

### PM2 (gerenciador de processos)

```bash
npm install -g pm2
pm2 start backend/server.js --name erp-backend
pm2 startup   # configura reinício automático
pm2 save
pm2 monit     # dashboard em tempo real
```

---

## 8. Plano de Recuperação de Desastres

### Falha do banco de dados

```
1. Verifique o serviço PostgreSQL
   sc query postgresql-x64-16

2. Tente reiniciar
   net start postgresql-x64-16

3. Se dados corrompidos — restaure o último backup
   gzip -d backups/erp_backup_XXXXXXXX.sql.gz
   psql -h localhost -U postgres -d erp_db -f erp_backup_XXXXXXXX.sql

4. Reexecute as migrations para garantir consistência
   cd backend && npm run db:migrate
```

### Falha do Redis

O sistema funciona sem Redis (blacklist de tokens desativada automaticamente).
Usuários com tokens "revogados" via logout poderão reusá-los até expirarem.
Baixo risco — tokens expiram em 1 dia (padrão).

```
1. Reiniciar Redis: net start Redis
2. O app reconecta automaticamente (reconnectStrategy configurada)
```

### Rollback de versão

```bash
# Voltar para o commit anterior
git checkout <commit-hash> -- backend/
cd backend && npm install && npm run db:migrate

# Ou via PM2
pm2 deploy production revert 1
```

### Contatos de emergência

| Papel | Responsável | Contato |
|---|---|---|
| Dev / Backend | Gui Marques | guilhermemarques@live.com |
| Infra / DB | — | — |
