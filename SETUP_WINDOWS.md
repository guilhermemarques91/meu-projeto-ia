# Setup no Windows 11 - ERP System

Guia de instalacao para rodar o ERP em uma maquina Windows 11 com servicos
**nativos** (sem Docker). PostgreSQL e Redis sao instalados diretamente como
servicos do Windows.

## Stack

| Componente | Versao alvo | Porta |
|------------|-------------|-------|
| Node.js | 18 LTS ou superior | - |
| PostgreSQL | 16 (nativo Windows) | 5432 |
| Redis | Redis para Windows / Memurai | 6379 |
| Ollama | ultima versao | 11434 |
| Backend (Express) | - | 3000 |
| Frontend (Vite) | - | 5173 |

---

## Passo 1 - Node.js e npm

1. Baixe o instalador LTS em https://nodejs.org/ (versao 18.x ou superior).
2. Durante a instalacao mantenha **"Add to PATH"** marcado.
3. Reinicie o terminal e verifique:

```powershell
node --version    # v18.x.x ou superior
npm --version     # 9.x.x ou superior
```

Se `node` nao for reconhecido, reinstale com "Add to PATH" marcado e reinicie
o Windows.

---

## Passo 2 - PostgreSQL nativo

1. Baixe o instalador oficial em
   https://www.postgresql.org/download/windows/ (EDB installer, versao 16).
2. Execute o instalador:
   - Defina uma senha para o superusuario `postgres` (anote-a).
   - Mantenha a porta padrao **5432**.
   - O instalador registra automaticamente o servico do Windows
     `postgresql-x64-16`.
3. Verifique se o servico esta rodando:

```powershell
Get-Service -Name "postgresql*"
```

O `Status` deve ser `Running`. Se nao estiver:

```powershell
Start-Service -Name "postgresql-x64-16"
```

4. Crie o banco da aplicacao (ajuste o caminho do `psql` conforme a versao):

```powershell
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -c "CREATE DATABASE erp_db;"
```

---

## Passo 3 - Redis nativo

O Redis nao tem build oficial para Windows. Use uma das opcoes:

**Opcao A - Memurai (recomendado, compativel com Redis)**

1. Baixe o instalador MSI em https://www.memurai.com/get-memurai
2. Instale com as opcoes padrao. O servico do Windows e registrado
   automaticamente (nome iniciando com `Memurai`).

**Opcao B - Redis para Windows (porte da comunidade)**

1. Baixe o MSI em https://github.com/tporadowski/redis/releases
2. Instale mantendo a opcao de registrar como servico do Windows.

Verifique o servico:

```powershell
Get-Service -Name "Redis*","Memurai*"
```

O `Status` deve ser `Running`.

---

## Passo 4 - Ollama (integracao de IA)

1. Baixe o instalador para Windows em https://ollama.com/download
2. Apos instalar, baixe o modelo usado pelo projeto:

```powershell
ollama pull qwen2.5-coder:7b
```

3. Verifique que a API esta no ar:

```powershell
curl http://localhost:11434/api/tags
```

A IA e opcional — o ERP funciona sem ela, apenas o chat de IA fica desabilitado.

---

## Passo 5 - Dependencias do projeto

```powershell
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

---

## Passo 6 - Configurar `backend/.env`

Copie o template e preencha:

```powershell
cd backend
Copy-Item .env.example .env
```

Valores minimos para ambiente local:

```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=erp_db
DB_USER=postgres
DB_PASSWORD=<senha definida no Passo 2>

JWT_SECRET=<gere um valor aleatorio>
JWT_REFRESH_SECRET=<gere outro valor aleatorio>

REDIS_HOST=localhost
REDIS_PORT=6379

CORS_ORIGIN=http://localhost:5173

OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5-coder:7b
```

`CORS_ORIGIN` deve corresponder exatamente a origem do frontend, senao o
navegador bloqueara as requisicoes.

---

## Passo 7 - Migrations e seeds

Com o PostgreSQL rodando:

```powershell
cd backend
npm run db:migrate
npm run db:seed
```

---

## Passo 8 - Iniciar backend e frontend

**Opcao A - Script unico (recomendado)**

Na raiz do projeto:

```powershell
.\start.ps1 -Setup    # primeira vez: verifica servicos, migra e semeia
.\start.ps1           # uso normal
.\start.ps1 -Stop     # encerra backend e frontend
```

O `start.ps1` verifica os servicos PostgreSQL e Redis do Windows, inicia o
Ollama, sobe backend e frontend e abre o navegador.

**Opcao B - Manual (dois terminais)**

```powershell
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

Acesse:

| Servico | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:3000/api |

---

## Testes

```powershell
cd backend
npm test                 # testes unitarios
npm run test:integration # testes de integracao
npm run test:coverage    # relatorio de cobertura (threshold 80%)
```

---

## Troubleshooting

**Servico PostgreSQL/Redis nao aparece em `Get-Service`**
O instalador pode nao ter registrado o servico. Reabra o instalador ou
inicie manualmente o executavel. Confira tambem `services.msc`.

**`Status` do servico e `Stopped`**

```powershell
Start-Service -Name "postgresql-x64-16"
Start-Service -Name "Memurai"   # ou o nome do servico Redis
```

**Erro de conexao com o banco**
Confirme que `DB_HOST=localhost`, `DB_PORT=5432` e a senha em `.env` batem
com o que foi definido na instalacao do PostgreSQL.

**Erro de CORS**
`CORS_ORIGIN` no `.env` deve ser exatamente `http://localhost:5173`.

**Porta 5173 ou 3000 em uso**

```powershell
netstat -ano | findstr :5173
taskkill /PID <PID> /F
```

**Ollama indisponivel**
Verifique com `curl http://localhost:11434/api/tags`. O chat de IA falha se
o Ollama nao estiver no ar; o restante do ERP continua funcionando.

**Estado de autenticacao travado**
Limpe o `localStorage` no navegador (DevTools > Application > Local Storage).

---

## Checklist

- [ ] Node.js 18+ instalado (`node --version`)
- [ ] PostgreSQL instalado e servico `Running` (`Get-Service "postgresql*"`)
- [ ] Banco `erp_db` criado
- [ ] Redis/Memurai instalado e servico `Running`
- [ ] Ollama instalado e modelo `qwen2.5-coder:7b` baixado (opcional)
- [ ] `npm install` executado em `backend/` e `frontend/`
- [ ] `backend/.env` configurado
- [ ] `npm run db:migrate` e `npm run db:seed` executados
- [ ] Frontend acessivel em http://localhost:5173
