# 🪟 WINDOWS - GUIA COMPLETO PARA ERP SYSTEM

## ⚡ VOCÊ JÁ TEM NODE.JS? ÓTIMO!

Se você tem Node.js instalado, o npm já vem junto! Vamos verificar e resolver o problema.

---

## 🔍 PASSO 1: VERIFICAR INSTALAÇÃO DO NODE.JS

Abra o **PowerShell** ou **Prompt de Comando** e execute:

```powershell
node --version
npm --version
```

**Esperado:**
```
v18.x.x
9.x.x (ou superior)
```

Se mostrou versões, você tem Node.js e npm funcionando! 🎉

---

## ❌ SE NÃO FUNCIONOU - RESOLVENDO O PROBLEMA

### Problema 1: "node não é reconhecido como comando"

**Solução:**

1. **Abra o PowerShell como Administrador:**
   - Clique no botão Iniciar
   - Digite "PowerShell"
   - Clique com botão direito > "Executar como administrador"

2. **Execute:**
```powershell
$env:Path -split ';' | Select-String -Pattern 'nodejs'
```

Se não retornar nada com "nodejs", siga para o Passo 2.

### Problema 2: Node.js não está no PATH (variável de ambiente)

**Solução Rápida:**

1. **Reinstale Node.js corretamente:**
   - Vá para: https://nodejs.org/
   - Baixe a versão **LTS 18.x**
   - Na instalação, deixe TODAS as opções marcadas (especialmente "Add to PATH")
   - Clique "Next" até o final

2. **Reinicie o Windows** (importante!)

3. **Abra novo PowerShell e teste:**
```powershell
node --version
npm --version
```

### Problema 3: npm não está instalado (raro)

Se o Node.js está, mas npm não:

**Solução:**

```powershell
# Abra PowerShell como Administrador

# Instale npm manualmente
npm install -g npm@latest

# Verifique
npm --version
```

---

## ✅ PASSO 2: VERIFICAR QUE ESTÁ FUNCIONANDO

Execute estes comandos no PowerShell:

```powershell
# Teste 1: Versão do Node
node --version

# Teste 2: Versão do npm
npm --version

# Teste 3: Locais dos executáveis
where.exe node
where.exe npm

# Teste 4: Criar projeto teste
npm create vite@latest teste -- --template react
cd teste
npm install
npm run dev

# Teste 5: Parar com Ctrl+C
# Se funcionou, você está pronto!
```

---

## 🚀 PASSO 3: CONFIGURAR PROJETO ERP NO WINDOWS

### 3.1 Criar Pasta do Projeto

```powershell
# Abra PowerShell
mkdir C:\Projetos\erp-system
cd C:\Projetos\erp-system
```

### 3.2 Clonar ou Copiar Arquivos

**Opção A: Se tem Git instalado**
```powershell
git clone seu-repositorio/erp-system.git .
```

**Opção B: Copiar arquivos manualmente**
- Copie todos os arquivos do planejamento para `C:\Projetos\erp-system\`

### 3.3 Instalar Dependências

```powershell
# Backend
cd backend
npm install

# Frontend (em outro PowerShell)
cd ../frontend
npm install
```

---

## 🐳 PASSO 4: INSTALAR DOCKER NO WINDOWS

Docker é essencial para PostgreSQL e tudo funcionar.

### 4.1 Download

Vá para: https://www.docker.com/products/docker-desktop

Baixe: **Docker Desktop for Windows**

### 4.2 Instalação

1. Execute o instalador
2. Deixe as opções padrão (WSL 2)
3. Reinicie Windows se pedido
4. Inicie o Docker Desktop (ele aparece no menu Iniciar)

### 4.3 Verificar Instalação

```powershell
docker --version
docker compose --version
```

**Esperado:**
```
Docker version 24.x
Docker Compose version 2.x
```

---

## ⚡ PASSO 5: COMEÇAR O ERP NO WINDOWS

### 5.1 Terminal 1 - Docker

```powershell
cd C:\Projetos\erp-system
docker compose up
```

Aguarde aparecer:
```
postgres | database system is ready to accept connections
backend | ✓ Server running on port 3000
frontend | VITE v4.x ready
```

**DEIXE ESTE TERMINAL ABERTO!**

### 5.2 Terminal 2 - Migrações do Banco

Abra novo PowerShell:

```powershell
cd C:\Projetos\erp-system\backend
npm run db:migrate
npm run db:seed
npm run db:check
```

### 5.3 Acessar no Navegador

```
http://localhost:5173      (Frontend)
http://localhost:3000      (Backend)
http://localhost:5050      (pgAdmin - admin@erp.com / admin123)
```

---

## 📁 ESTRUTURA NO WINDOWS

```
C:\Projetos\erp-system\
├── backend\
│   ├── package.json
│   ├── .env
│   └── ...
├── frontend\
│   ├── package.json
│   └── ...
├── docker-compose.yml
├── .env.example
└── ...
```

---

## 🧪 TESTES NO WINDOWS

```powershell
cd C:\Projetos\erp-system\backend

# Testes unitários
npm test

# Modo contínuo
npm run test:watch

# Com cobertura
npm run test:coverage
```

---

## 🔧 COMANDOS FREQUENTES NO WINDOWS

```powershell
# PowerShell
# Voltar para pasta do projeto
cd C:\Projetos\erp-system

# Ver status Docker
docker compose ps

# Parar tudo
docker compose down

# Reiniciar
docker compose restart

# Ver logs
docker compose logs -f

# Parar backend (Ctrl+C no terminal onde rodou)

# Abrir pasta em Explorer
explorer .

# Abrir em VS Code
code .

# Abrir pasta em editor padrão
start .
```

---

## 🐛 TROUBLESHOOTING NO WINDOWS

### ❌ "npm: The term 'npm' is not recognized"

**Solução:**

1. Reinstale Node.js de https://nodejs.org/
2. **IMPORTANTE:** Na instalação, deixe "Add to PATH" marcado
3. Reinicie Windows
4. Abra novo PowerShell e teste

### ❌ "Docker daemon is not running"

**Solução:**

1. Abra Docker Desktop (Iniciar > Docker Desktop)
2. Aguarde aparecer o ícone do Docker na bandeja
3. Tente novamente

### ❌ "Port 5173 already in use"

**Solução:**

```powershell
# Encontrar processo usando porta
netstat -ano | findstr :5173

# Matar processo (substitua PID pelo número)
taskkill /PID <PID> /F

# Ou mudar porta no vite.config.js
```

### ❌ "Cannot find module"

**Solução:**

```powershell
cd backend
rm -r node_modules
rm package-lock.json
npm install

cd ../frontend
rm -r node_modules
rm package-lock.json
npm install
```

### ❌ "WSL 2 installation is incomplete"

**Solução:**

Docker precisa de WSL 2:

1. Abra PowerShell como Administrador
2. Execute:
```powershell
wsl --install
```
3. Reinicie Windows
4. Instale Docker novamente

---

## ✅ CHECKLIST WINDOWS

- [ ] Node.js v18 instalado (`node --version`)
- [ ] npm funciona (`npm --version`)
- [ ] Docker Desktop instalado e rodando
- [ ] Docker Compose funciona (`docker compose --version`)
- [ ] Git instalado (opcional)
- [ ] Projeto clonado em `C:\Projetos\erp-system\`
- [ ] .env configurado (`backend\.env`)
- [ ] `docker compose up` rodando
- [ ] `npm run db:migrate` executado
- [ ] `http://localhost:5173` acessível
- [ ] Testes passam (`npm test`)

---

## 🎯 PRÓXIMOS PASSOS

1. **Agora:**
   - Terminal 1: `docker compose up`
   - Terminal 2: `npm run db:migrate && npm run db:seed`
   - Navegador: `http://localhost:5173`

2. **Esta semana:**
   - Leia: `ERP_Planejamento_Completo.docx`
   - Estude: `auth.service.test.js`
   - Execute: `npm test`

3. **Este mês:**
   - Implemente Fase 1 (Setup)
   - Implemente Fase 2 (Autenticação)
   - Comece Fase 3 (Módulos)

---

## 📝 ATALHOS ÚTEIS NO WINDOWS

```powershell
# Abrir pasta atual em Explorer
explorer .

# Abrir VS Code
code .

# Ver arquivos
ls
dir

# Entrar em pasta
cd nome-pasta

# Subir uma pasta
cd ..

# Voltar para C:
cd C:\

# Limpar tela
clear

# Ver conteúdo de arquivo
cat nome-arquivo.txt

# Criar pasta
mkdir nome-pasta

# Criar arquivo
New-Item nome-arquivo.txt
```

---

## 🚀 COMANDOS ESSENCIAIS WINDOWS

```powershell
# Setup (executar uma única vez)
cd C:\Projetos\erp-system
docker compose up -d
cd backend
npm run db:migrate
npm run db:seed

# Desenvolvimento (diariamente)
# Terminal 1
cd C:\Projetos\erp-system
docker compose up

# Terminal 2
cd C:\Projetos\erp-system\backend
npm run dev

# Terminal 3
cd C:\Projetos\erp-system\frontend
npm run dev

# Terminal 4
cd C:\Projetos\erp-system\backend
npm test
```

---

## 💡 DICAS PARA WINDOWS

✅ Use PowerShell (mais robusto que CMD)
✅ Docker é melhor no Windows com WSL 2
✅ Mantenha Docker Desktop rodando
✅ Reinicie Windows se algo parar de funcionar
✅ Use "/" em caminhos do terminal (funciona igual)
✅ Crie atalhos no Desktop para pastas frequentes
✅ Instale VS Code Extensions para Node.js

---

## 🔗 LINKS IMPORTANTES

- Node.js: https://nodejs.org/
- Docker: https://www.docker.com/
- Git: https://git-scm.com/
- VS Code: https://code.visualstudio.com/

---

**Você está pronto para Windows!** 🪟🚀

Próximo passo: `docker compose up`
