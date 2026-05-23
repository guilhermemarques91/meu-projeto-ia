# 📋 ÍNDICE DE DOCUMENTOS - ERP SYSTEM

## 📌 COMECE AQUI

### 1. **SETUP_WINDOWS.md** ⚡ (PRINCIPAL)
   - Instalação passo a passo no Windows 11
   - Setup nativo de PostgreSQL e Redis (sem Docker)
   - Configuração de Node.js, Ollama e `backend/.env`
   - Comandos mais usados e troubleshooting
   - **LEIA PRIMEIRO**

### 2. **ERP_Planejamento_Completo.docx** 📖
   - Visão geral do projeto
   - Arquitetura técnica completa
   - Tarefas detalhadas por fase
   - Estratégia de testes (Pirâmide de Testes)
   - Exemplos de testes unitários
   - Exemplos de testes de integração
   - Exemplos de testes E2E
   - Banco de dados (Schema SQL)
   - Todos os comandos de execução
   - Checklist antes de deployar

### 3. **CLAUDE.md** 📚 (DETALHADO)
   - Arquitetura e padrões do código
   - Requisitos do sistema
   - Setup do banco de dados
   - Como rodar Backend e Frontend
   - Como executar todos os tipos de testes
   - Verificação de qualidade de código
   - Troubleshooting detalhado

---

## 🔧 ARQUIVOS DE CONFIGURAÇÃO

### **start.ps1**
- Script único de inicialização (PowerShell)
- Verifica os serviços nativos PostgreSQL e Redis do Windows
- Sobe Ollama, backend e frontend
- `.\start.ps1 -Setup` na primeira vez; `.\start.ps1 -Stop` para encerrar

### **backend/.env.example**
- Template de variáveis de ambiente
- Incluindo: DB, JWT, Redis, CORS, Ollama
- Copie para `backend/.env` e preencha

### **backend/package.json**
- Todas as dependências necessárias
- Scripts npm para testes, lint, etc
- Versões pinadas e seguras

---

## 📝 EXEMPLOS DE TESTES

### **auth.service.test.js** (Teste Unitário)
```javascript
- ✅ Criar usuário com sucesso
- ✅ Rejeitar email duplicado
- ✅ Validar senha fraca
- ✅ Fazer login
- ✅ Validar token JWT
- ✅ Hash de senha
- ✅ Comparação de senha
```
**Como rodar:** `npm test -- auth.service.test.js`

### **auth.api.integration.test.js** (Teste de Integração)
```javascript
- ✅ POST /api/auth/register
  - Email válido/inválido
  - Email duplicado
  - Senha fraca
  - Campos obrigatórios

- ✅ POST /api/auth/login
  - Credenciais corretas
  - Email não existe
  - Senha incorreta
  - Token JWT válido

- ✅ GET /api/auth/me (Autenticado)
  - Sem token
  - Token inválido
  - Token expirado

- ✅ POST /api/auth/logout
- ✅ POST /api/auth/refresh-token
```
**Como rodar:** `npm run test:integration`

---

## 🚀 PRIMEIROS PASSOS

Pré-requisito: PostgreSQL e Redis instalados como serviços nativos do
Windows. Veja **SETUP_WINDOWS.md** para a instalação detalhada.

### Opção 1: Script único (RECOMENDADO)
```powershell
.\start.ps1 -Setup    # primeira vez: verifica serviços, migra e semeia
.\start.ps1           # uso normal
```
Abre http://localhost:5173 automaticamente.

### Opção 2: Manual
```powershell
# Terminal 1: Backend
cd backend
npm install
npm run db:migrate
npm run db:seed
npm run dev

# Terminal 2: Frontend
cd frontend
npm install
npm run dev
```

---

## 📊 ESTRUTURA DO PROJETO

```
erp-system/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── services/
│   ├── tests/
│   │   ├── unit/
│   │   ├── integration/
│   │   └── fixtures/
│   ├── .env.example
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── App.jsx
│   └── package.json
│
├── database/
│   ├── migrations/
│   ├── seeds/
│   └── schema.sql
│
├── start.ps1
└── docs/
    ├── API.md
    ├── SETUP.md
    └── TESTES.md
```

---

## 🔄 FLUXO DE DESENVOLVIMENTO

### Dia 1: Setup
- [ ] Ler SETUP_WINDOWS.md
- [ ] Executar `.\start.ps1 -Setup`
- [ ] Acessar http://localhost:5173
- [ ] Verificar todos os serviços rodando

### Dia 2: Conhecer a Arquitetura
- [ ] Ler ERP_Planejamento_Completo.docx (Seções 1-3)
- [ ] Ler CLAUDE.md (arquitetura e padrões)
- [ ] Explorar os exemplos de teste

### Dia 3: Começar Desenvolvimento
- [ ] Rodar testes: `npm test`
- [ ] Criar primeiro teste: copie auth.service.test.js
- [ ] Entender estrutura de testes

### Em Andamento
- [ ] Desenvolver módulo por módulo
- [ ] Sempre escrever testes antes de código (TDD)
- [ ] Manter cobertura >= 80%

---

## ✅ TESTES E QUALIDADE

### Pirâmide de Testes
```
      /\      <- E2E (10%)
     /  \        Cypress - Fluxos completos
    /____\
   /      \  <- Integração (30%)
  /        \    Supertest - APIs REST
 /____    __\
/_________\  <- Unitários (60%)
             Jest - Funções isoladas
```

### Cobertura Esperada
- ✅ 80% de cobertura mínima
- ✅ 100% das funções críticas
- ✅ Relatório HTML: `npm run test:coverage`

### Antes de Enviar Código
```bash
npm run lint        # Verificar
npm run lint:fix    # Corrigir
npm run format      # Formatar
npm test            # Testar
npm run test:coverage  # Cobertura
```

---

## 🔐 SEGURANÇA

### Implementado
- ✅ Bcryptjs para hash de senhas
- ✅ JWT com refresh tokens
- ✅ CORS configurado
- ✅ Helmet para headers de segurança
- ✅ Validação de dados com Joi
- ✅ Rate limiting recomendado
- ✅ Logging de ações
- ✅ Auditoria de usuários

### Checklist Antes de Produção
- [ ] Variáveis de ambiente configuradas
- [ ] JWT_SECRET alterado
- [ ] CORS restrito a domínios legítimos
- [ ] Logs estruturados
- [ ] Backup de BD configurado
- [ ] Certificado SSL/TLS
- [ ] Monitoramento ativo
- [ ] Plano de recuperação de desastres

---

## 📦 MÓDULOS DO ERP

> **Cronograma em revisão.** A ordem e o sequenciamento de entregas dos
> módulos estão sendo reavaliados — esta lista reflete apenas o escopo
> previsto, não prazos.

### Backend (Node.js + Express)
1. **Autenticação** (JWT + refresh tokens)
2. **Compras**
3. **Estoque**
4. **Cardápio**
5. **Vendas/PDV**
6. **Financeiro**
7. **Relatórios** - Integrado em cada módulo

### Frontend (React + Vite)
1. **Login**
2. **Dashboard**
3. **PDV**
4. **Estoque**
5. **Cardápio**
6. **Relatórios**

---

## 🎯 PRÓXIMAS AÇÕES

### IMEDIATAMENTE
1. Ler **SETUP_WINDOWS.md**
2. Executar `.\start.ps1 -Setup`
3. Acessar http://localhost:5173

### HOJE
4. Ler **ERP_Planejamento_Completo.docx**
5. Explorar código backend
6. Rodar `npm test`

### EM SEGUIDA
7. Ler **CLAUDE.md** completamente
8. Criar seu primeiro teste unitário
9. Entender estrutura de pastas

---

## 📞 DÚVIDAS FREQUENTES

**P: Como começo do zero?**
A: Leia SETUP_WINDOWS.md e execute `.\start.ps1 -Setup`

**P: Preciso ter experiência em programação?**
A: Sim, este é um projeto profissional. A documentação assume conhecimento de:
- JavaScript/Node.js (Básico)
- React (Básico)
- SQL (Básico)
- Terminal/Linha de comando

**P: Posso usar outra tecnologia?**
A: Este planejamento usa Node.js + React. Você pode adaptar, mas os exemplos de testes estão prontos.

**P: E testes? São realmente necessários?**
A: SIM! Os exemplos mostram como fazer. Teste = menos bugs em produção.

---

## 📄 RESUMO DOS DOCUMENTOS

| Arquivo | Tipo | Descrição |
|---------|------|-----------|
| SETUP_WINDOWS.md | Markdown | Instalação passo a passo no Windows |
| ERP_Planejamento_Completo.docx | Word | Planejamento em detalhes |
| CLAUDE.md | Markdown | Arquitetura e padrões do código |
| start.ps1 | PowerShell | Script único de inicialização |
| backend/.env.example | Config | Variáveis de ambiente necessárias |
| auth.service.test.js | Código | Teste unitário exemplo |
| auth.api.integration.test.js | Código | Teste integração exemplo |


