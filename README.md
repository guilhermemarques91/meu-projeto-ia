# 📋 ÍNDICE DE DOCUMENTOS - ERP SYSTEM

## 📌 COMECE AQUI

### 1. **GUIA_RAPIDO.md** ⚡ (5 MIN)
   - Instalação rápida em 5 minutos
   - Como rodar sem Docker
   - Comandos mais usados
   - Troubleshooting rápido
   - **LEIA PRIMEIRO SE ESTÁ COM PRESSA**

### 2. **ERP_Planejamento_Completo.docx** 📖 (PRINCIPAL)
   - Visão geral do projeto
   - Arquitetura técnica completa
   - Cronograma de 26 semanas
   - Tarefas detalhadas por fase
   - Estratégia de testes (Pirâmide de Testes)
   - Exemplos de testes unitários
   - Exemplos de testes de integração
   - Exemplos de testes E2E
   - Banco de dados (Schema SQL)
   - Todos os comandos de execução
   - Checklist antes de deployar

### 3. **GUIA_INSTALACAO.md** 📚 (DETALHADO)
   - Instalação passo a passo
   - Requisitos do sistema
   - Setup banco de dados (Docker e Local)
   - Como rodar Backend e Frontend
   - Como executar todos os tipos de testes
   - Verificação de qualidade de código
   - Documentação de API
   - Troubleshooting detalhado
   - Schema básico do banco de dados

---

## 🔧 ARQUIVOS DE CONFIGURAÇÃO

### **docker-compose.yml**
- Orquestra 4 serviços:
  - PostgreSQL (Banco de dados)
  - Backend (Express na porta 3000)
  - Frontend (React na porta 5173)
  - pgAdmin (Gerenciador de BD na porta 5050)
- Copie para a raiz do seu projeto

### **.env.example**
- Template de variáveis de ambiente
- Incluindo: DB, JWT, SEFAZ, AWS, Redis
- Copie para `backend/.env` e preencha

### **Dockerfile.backend**
- Imagem Docker para o Backend
- Health checks inclusos
- Pronto para produção

### **package.backend.json**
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

### Opção 1: Com Docker (RECOMENDADO)
```bash
1. docker-compose up
2. Aguarde 10 segundos
3. Abra http://localhost:5173
4. Pronto!
```
⏱️ **5 minutos**

### Opção 2: Sem Docker
```bash
Terminal 1: Backend
  cd backend
  npm install
  npm run db:migrate
  npm run db:seed
  npm run dev

Terminal 2: Frontend
  cd frontend
  npm install
  npm run dev

Terminal 3: PostgreSQL (local)
  # Já deve estar instalado
  psql -U postgres -d erp_db
```
⏱️ **10 minutos**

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
│   │   └── App.js
│   └── package.json
│
├── mobile/
│   └── (React Native para app garçom)
│
├── database/
│   ├── migrations/
│   ├── seeds/
│   └── schema.sql
│
├── docker-compose.yml
├── .env.example
└── docs/
    ├── API.md
    ├── SETUP.md
    └── TESTES.md
```

---

## 🔄 FLUXO DE DESENVOLVIMENTO

### Dia 1: Setup
- [ ] Ler GUIA_RAPIDO.md
- [ ] Executar docker-compose up
- [ ] Acessar http://localhost:5173
- [ ] Verificar todos os serviços rodando

### Dia 2: Conhecer a Arquitetura
- [ ] Ler ERP_Planejamento_Completo.docx (Seções 1-3)
- [ ] Entender o cronograma (Seção 4)
- [ ] Explorar os exemplos de teste

### Dia 3: Começar Desenvolvimento
- [ ] Ler GUIA_INSTALACAO.md
- [ ] Rodar testes: `npm test`
- [ ] Criar primeiro teste: copie auth.service.test.js
- [ ] Entender estrutura de testes

### Semanas Seguintes
- [ ] Seguir cronograma de 26 semanas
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

## 📱 MÓDULOS DO ERP

### Backend (Node.js + Express)
1. **Autenticação** (JWT + Passport) - Semanas 3-4
2. **Compras** - Semana 5
3. **Estoque** - Semana 6
4. **Cardápio** - Semana 7
5. **Vendas/PDV** - Semanas 8-9
6. **Financeiro** - Semana 10
7. **Relatórios** - Integrado em cada módulo

### Frontend (React + Vite)
1. **Login** - Semana 11
2. **Dashboard** - Semana 12
3. **PDV** - Semana 13
4. **Estoque** - Semana 14
5. **Cardápio** - Semana 15
6. **Relatórios** - Semana 16

### Mobile (React Native)
1. **App Garçom** - Semanas 17-20
   - Pedidos de mesas
   - Sincronização offline
   - Notificações push

### Fiscal (Sefaz)
1. **NF-e** - Semanas 21-24
2. **Cálculo de Impostos**
3. **Integração Sefaz**

---

## 🎯 PRÓXIMAS AÇÕES

### IMEDIATAMENTE
1. Ler **GUIA_RAPIDO.md** (5 min)
2. Executar `docker-compose up` (5 min)
3. Acessar http://localhost:5173 (1 min)

### HOJE
4. Ler **ERP_Planejamento_Completo.docx** (1 hora)
5. Explorar código backend
6. Rodar `npm test` (5 min)

### ESTA SEMANA
7. Ler **GUIA_INSTALACAO.md** completamente
8. Criar seu primeiro teste unitário
9. Entender estrutura de pastas
10. Planejar primeira tarefa da Fase 1

### ESTE MÊS
11. Concluir Fase 1 (Setup + Infraestrutura)
12. Concluir Fase 2 (Autenticação)
13. Iniciar Fase 3 (Módulos)

---

## 📞 DÚVIDAS FREQUENTES

**P: Como começo do zero?**
A: Leia GUIA_RAPIDO.md e execute `docker-compose up`

**P: Preciso ter experiência em programação?**
A: Sim, este é um projeto profissional. A documentação assume conhecimento de:
- JavaScript/Node.js (Básico)
- React (Básico)
- SQL (Básico)
- Terminal/Linha de comando

**P: Posso usar outra tecnologia?**
A: Este planejamento usa Node.js + React. Você pode adaptar, mas os exemplos de testes estão prontos.

**P: Quanto tempo leva?**
A: 26 semanas (6 meses) trabalhando 40h/semana. Ajuste conforme equipe.

**P: E testes? São realmente necessários?**
A: SIM! Os exemplos mostram como fazer. Teste = menos bugs em produção.

---

## 📄 RESUMO DOS DOCUMENTOS

| Arquivo | Tipo | Tempo | Descrição |
|---------|------|-------|-----------|
| GUIA_RAPIDO.md | Markdown | 5 min | Começo rápido |
| ERP_Planejamento_Completo.docx | Word | 2 horas | Tudo em detalhes |
| GUIA_INSTALACAO.md | Markdown | 30 min | Passo a passo |
| docker-compose.yml | Config | - | 4 serviços prontos |
| .env.example | Config | - | Variáveis necessárias |
| auth.service.test.js | Código | - | Teste unitário exemplo |
| auth.api.integration.test.js | Código | - | Teste integração exemplo |


