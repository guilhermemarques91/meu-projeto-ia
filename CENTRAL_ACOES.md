# CENTRAL DE ACOES — ERP Restaurante/Negócio

> Arquivo operacional de desenvolvimento. Atualizar a cada conclusão de tarefa ou fase.
> Ultima atualizacao: 2026-05-22 — Fase 1 CONCLUIDA

---

## Estado Atual do Projeto

### O que está COMPLETO (nao reimplementar)

| Componente                  | Backend                              | Frontend                              |
|-----------------------------|--------------------------------------|---------------------------------------|
| Auth (JWT + refresh)        | [x] service, controller, rotas       | [x] Login, PrivateRoute, interceptor  |
| Compras / Purchase Orders   | [x] service, controller, rotas       | [x] list, form, detalhes              |
| Recebimento de compras      | [x] service, controller, rotas       | [x] tela de recebimento               |
| NF-e entrada (XML parser)   | [x] service, controller, rotas       | [x] list, entrada, detalhes           |
| Produtos (catalogo compras) | [x] service, controller, rotas       | [ ] sem tela dedicada ainda           |
| Fornecedores                | [x] service, controller, rotas       | [ ] sem tela dedicada ainda           |
| CRM — Clientes              | [x] service, controller, rotas       | [x] list, form, detalhes              |
| CRM — Oportunidades         | [x] service, controller, rotas       | [x] Kanban, form, detalhes            |
| CRM — Atividades            | [x] service, controller, rotas       | [x] list, form                        |
| IA Chat (Ollama)            | [x] service, rotas                   | [x] AiChat flutuante                  |

### O que está no banco MAS SEM CODIGO ainda

| Tabela(s) da migration 001  | Status                                      |
|-----------------------------|---------------------------------------------|
| `mesas`                     | Schema OK — sem model/service/controller    |
| `pedidos`, `pedido_itens`   | Schema OK — sem model/service/controller    |
| `categorias`                | Schema OK — sem model/service/controller    |
| `produtos` (cardápio)       | Schema OK — sem model/service/controller    |

### O que NAO existe ainda (schema + codigo)

| Modulo           | Migration | Model | Service | Controller | Frontend |
|------------------|-----------|-------|---------|------------|----------|
| Estoque          | [ ]       | [ ]   | [ ]     | [ ]        | [ ]      |
| Financeiro       | [ ]       | [ ]   | [ ]     | [ ]        | [ ]      |
| Fiscal Saida     | [ ]       | [ ]   | [ ]     | [ ]        | [ ]      |
| Relatorios       | —         | —     | [ ]     | [ ]        | [ ]      |
| Admin/Usuarios   | —         | [ ]   | [ ]     | [ ]        | [ ]      |

---

## PROXIMA ACAO IMEDIATA

**Fase atual: FASE 2 — PDV / Pedidos / Mesas**

**Acao especifica agora:**
Implementar os models, services, controllers e rotas para mesas, pedidos, itens de pedido e cardápio. As tabelas já existem desde a migration 001.

Ordem de execucao:
1. Criar models: `mesa.model.js`, `pedido.model.js`, `pedidoItem.model.js`, `categoria.model.js`, `cardapio.model.js`
2. Criar services: `mesa.service.js`, `pedido.service.js`, `cardapio.service.js`
3. Integrar com estoque: ao fechar pedido → `estoqueService.baixaPedido()`
4. Integrar com financeiro (quando Fase 3 existir): chamar `financeiroService.registrarReceita()`
5. Criar controllers e routes, registrar em `routes/index.js`
6. Criar testes unitários
7. Criar frontend: MesasGrid, PedidoAbrir, PedidoDetalhes, CardapioSelector

---

## FASE ATUAL: FASE 2 — PDV / Pedidos / Mesas

### Checklist da Fase 2

- [ ] `backend/models/mesa.model.js` implementado
- [ ] `backend/models/pedido.model.js` implementado
- [ ] `backend/models/pedidoItem.model.js` implementado
- [ ] `backend/models/categoria.model.js` implementado
- [ ] `backend/models/cardapio.model.js` implementado (alias para `produtos` cardápio)
- [ ] `backend/services/cardapio.service.js` — CRUD categorias e produtos do cardápio
- [ ] `backend/services/mesa.service.js` — status (livre/ocupada/reservada), vinculo com pedido
- [ ] `backend/services/pedido.service.js` — state machine: `aberto→em_preparo→pronto→entregue→fechado` (ou `cancelado`)
  - [ ] `abrirPedido(mesaId, userId)` muda mesa para 'ocupada'
  - [ ] `adicionarItem(pedidoId, produtoId, quantidade)` valida produto do cardápio
  - [ ] `removerItem(pedidoId, itemId)` apenas se pedido 'aberto'
  - [ ] `transicionarStatus(pedidoId, novoStatus, userId)` com efeitos colaterais
  - [ ] Ao fechar: `estoqueService.baixaPedido(pedidoId, itens)` + mesa liberada
- [ ] Controllers e routes para mesa, pedido, cardápio criados
- [ ] Rotas registradas em `backend/routes/index.js`
- [ ] Testes unitários `pedido.service.test.js` e `mesa.service.test.js` >= 80%
- [ ] Frontend: `MesasGrid.jsx`, `PedidoAbrir.jsx`, `PedidoDetalhes.jsx`, `CardapioSelector.jsx`
- [ ] Rotas `/pdv`, `/pdv/mesas`, `/pdv/pedido/:id` em `App.jsx`
- [ ] `npm run test:coverage` ainda >= 80% globalmente

---

## [CONCLUIDA] FASE 1 — Estoque

**Resultado (2026-05-22):** 368 testes passando, 19 suites, 0 falhas.
Cobertura: Lines 96.53% · Branches 84.84% · Functions 96.39%

### Arquivos criados

**Backend:**
- `backend/database/migrations/006_estoque.sql` — tabela `estoque_movimentacoes` + `ALTER TABLE products ADD COLUMN estoque_atual/estoque_minimo`
- `backend/models/estoque.model.js`
- `backend/services/estoque.service.js` — todos os contratos implementados com `SELECT FOR UPDATE` para evitar race condition
- `backend/controllers/estoque.controller.js`
- `backend/routes/estoque.routes.js`
- `backend/tests/unit/estoque.service.test.js` (12 testes)

**Modificados:**
- `backend/services/invoice.service.js` — `confirmarNfe()` agora chama `estoqueService.entradaNfe()`
- `backend/controllers/invoice.controller.js` — passa `req.user.id` para `confirmarNfe()`
- `backend/routes/index.js` — rota `/estoque` registrada

**Frontend:**
- `frontend/src/services/estoque.service.js`
- `frontend/src/pages/estoque/EstoqueNav.jsx`
- `frontend/src/pages/estoque/EstoqueList.jsx` — saldos + modal de ajuste manual
- `frontend/src/pages/estoque/EstoqueMovimentacoes.jsx` — histórico com filtros
- `frontend/src/pages/estoque/EstoqueAlertas.jsx` — produtos abaixo do mínimo
- `frontend/src/App.jsx` — rotas `/estoque/*` adicionadas

### Decisao de arquitetura (importante)

A tabela `products` (migration 003) não tinha `estoque_atual`/`estoque_minimo`. A migration 006 os adicionou via `ALTER TABLE ADD COLUMN IF NOT EXISTS`. Todo o módulo de estoque opera sobre `products` (UUID PK) — não sobre `produtos` (SERIAL PK, que é o cardápio do PDV).

---

## [CONCLUIDA] FASE 0 — Testes

**Resultado (2026-05-22):** 344 testes passando, 18 suites, 0 falhas.
Cobertura: Lines 97.51% · Branches 84.81% · Functions 96.09%

### Arquivos criados em `backend/tests/unit/`

`nfe.service.test.js`, `product.service.test.js`, `invoice.service.test.js`,
`customer.service.test.js`, `opportunity.service.test.js`, `activity.service.test.js`,
`auth.service.test.js`, `purchaseReceipt.service.test.js`, `contact.service.test.js`,
`ai.service.test.js`, `models.test.js`, `controllers.test.js`,
`ai.controller.test.js`, `middleware.test.js`

Modificados: `purchaseOrder.test.js` (casos adicionados),
`purchaseOrder.integration.test.js` (fixture UUID corrigido),
`server.integration.test.js` (novo — health-check, CORS, error handler)

### Desvios do plano original (achados reais no codigo)

| Item do plano                         | Realidade encontrada                                              |
|---------------------------------------|-------------------------------------------------------------------|
| `supplier.service.js`                 | Nao existe — logica esta no `supplier.controller.js` direto      |
| Deduplicacao CPF/CNPJ em customers    | Nao implementada — service so valida `nome`                       |
| `deleteProduct()` em product.service  | Nao existe — apenas get, create, update                           |
| `getOpportunitiesByCustomer()`        | Metodo real e `listar(filtros)`                                   |
| Transicao invalida retorna 400        | `opportunity.service` retorna **422** (nao 400)                   |
| `activity.service` valida customer_id | Valida `titulo` e `tipo` (nao customer_id)                        |

### Pendencias tecnicas identificadas

- `npm run lint` esta quebrado: ESLint v9 exige `eslint.config.js` que nao existe no repo
- API usa **400** nos services e **422** no middleware `validate.js` — inconsistencia de contrato

---

## Checklist da Fase 0 (HISTORICO)
  - [ ] parseNfe() sem elemento infNFe lanca erro status 400
  - [ ] parseNfe() com det como objeto unico (nao array) funciona

- [ ] `backend/tests/unit/supplier.service.test.js`
  - [ ] getSuppliers() retorna lista
  - [ ] getSupplierById() retorna fornecedor ou lanca 404
  - [ ] createSupplier() valida campos obrigatorios

- [ ] `backend/tests/unit/product.service.test.js`
  - [ ] getProducts() retorna lista
  - [ ] getProductById() retorna produto ou lanca 404
  - [ ] createProduct() valida name obrigatorio
  - [ ] createProduct() valida supplierId existente
  - [ ] createProduct() bloqueia codigo duplicado (409)
  - [ ] updateProduct() mapeia campos corretamente

#### Services com dependencias (segundo)

- [ ] `backend/tests/unit/invoice.service.test.js`
  - [ ] previewXml() delega para parseNfe
  - [ ] importarNfe() rejeita chave de acesso duplicada (409)
  - [ ] importarNfe() cria fornecedor automaticamente se nao existir
  - [ ] importarNfe() vincula produto existente por EAN
  - [ ] importarNfe() cria produto novo se nao encontrado
  - [ ] confirmarNfe() rejeita nota que nao esta pending
  - [ ] cancelarNfe() rejeita nota ja confirmada

- [ ] `backend/tests/unit/purchaseOrder.service.test.js` (verificar se ja existe)
  - [ ] createPurchaseOrder() valida supplierId
  - [ ] createPurchaseOrder() valida minimo 1 item
  - [ ] Transicoes validas: draft→sent, sent→confirmed, confirmed→received
  - [ ] Transicoes invalidas lancam erro 400
  - [ ] updatePurchaseOrder() bloqueado se nao for draft

- [ ] `backend/tests/unit/purchaseReceipt.service.test.js`
  - [ ] createReceipt() exige PO confirmada ou partial
  - [ ] createReceipt() transiciona PO para received

#### CRM services

- [ ] `backend/tests/unit/customer.service.test.js`
  - [ ] CRUD basico com validacoes
  - [ ] Deduplicacao por CPF/CNPJ

- [ ] `backend/tests/unit/opportunity.service.test.js`
  - [ ] createOpportunity() valida customer_id existente
  - [ ] Transicoes de status

- [ ] `backend/tests/unit/activity.service.test.js`
  - [ ] createActivity() valida customer_id ou opportunity_id

#### Meta de cobertura

- [ ] `npm run test:coverage` passa com >= 80% em lines, functions, branches
- [ ] `npm test` verde sem nenhum erro

---

## CRITERIOS DE QUALIDADE MINIMOS POR FASE

### Para avancar da Fase 0 para a Fase 1 (Estoque)

**Testes:**
- [ ] `npm run test:coverage` >= 80% globalmente
- [ ] Zero testes falhando

**Endpoints funcionando (testar manualmente):**
```powershell
# Auth
$body = '{"email":"admin@erp.com","password":"Admin@2024"}'
$token = (Invoke-RestMethod -Method POST -Uri "http://localhost:3000/api/auth/login" -Body $body -ContentType "application/json").token

# Headers para requisicoes autenticadas
$headers = @{ Authorization = "Bearer $token" }

# Produtos
Invoke-RestMethod -Method GET -Uri "http://localhost:3000/api/products" -Headers $headers
# Esperado: array de produtos (pode ser vazio)

# Fornecedores
Invoke-RestMethod -Method GET -Uri "http://localhost:3000/api/suppliers" -Headers $headers
# Esperado: array de fornecedores

# NF-e
Invoke-RestMethod -Method GET -Uri "http://localhost:3000/api/invoices" -Headers $headers
# Esperado: array de notas

# Compras
Invoke-RestMethod -Method GET -Uri "http://localhost:3000/api/purchase-orders" -Headers $headers
# Esperado: array de POs

# CRM
Invoke-RestMethod -Method GET -Uri "http://localhost:3000/api/customers" -Headers $headers
# Esperado: array de clientes
```

### Para avancar da Fase 1 para a Fase 2 (PDV)

**Testes:**
- [ ] `estoqueService.test.js` >= 80%
- [ ] Testes de integracao: confirmar NF-e → movimentacao gerada

**Endpoints funcionando:**
```powershell
# Saldo de produto
Invoke-RestMethod -Method GET -Uri "http://localhost:3000/api/estoque/saldo?produto_id=UUID_AQUI" -Headers $headers
# Esperado: { saldo: number }

# Alertas de estoque minimo
Invoke-RestMethod -Method GET -Uri "http://localhost:3000/api/estoque/alertas" -Headers $headers
# Esperado: array de produtos com saldo abaixo do minimo

# Ajuste manual
$ajuste = '{"produto_id":"UUID","quantidade":10,"observacao":"Inventario inicial"}'
Invoke-RestMethod -Method POST -Uri "http://localhost:3000/api/estoque/ajuste" -Body $ajuste -ContentType "application/json" -Headers $headers
# Esperado: movimentacao criada

# Integracao: confirmar NF-e e verificar estoque
Invoke-RestMethod -Method POST -Uri "http://localhost:3000/api/invoices/UUID_NF/confirmar" -Headers $headers
# Depois:
Invoke-RestMethod -Method GET -Uri "http://localhost:3000/api/estoque/movimentacoes?origem=nfe" -Headers $headers
# Esperado: movimentacoes geradas pela NF-e
```

### Para avancar da Fase 2 para a Fase 3 (Financeiro)

**Testes:**
- [ ] `pedidoService.test.js` e `mesaService.test.js` >= 80%
- [ ] Integracao: fechar pedido → estoque baixado + mesa liberada

**Endpoints funcionando:**
```powershell
# Mesas
Invoke-RestMethod -Method GET -Uri "http://localhost:3000/api/mesas" -Headers $headers
# Esperado: array de mesas com status

# Cardapio
Invoke-RestMethod -Method GET -Uri "http://localhost:3000/api/cardapio" -Headers $headers
# Esperado: produtos ativos com categoria

# Abrir pedido
$pedido = '{"mesa_id":1}'
$novoPedido = Invoke-RestMethod -Method POST -Uri "http://localhost:3000/api/pedidos" -Body $pedido -ContentType "application/json" -Headers $headers

# Adicionar item
$item = '{"produto_id":1,"quantidade":2}'
Invoke-RestMethod -Method POST -Uri "http://localhost:3000/api/pedidos/$($novoPedido.id)/itens" -Body $item -ContentType "application/json" -Headers $headers

# Fechar pedido
Invoke-RestMethod -Method POST -Uri "http://localhost:3000/api/pedidos/$($novoPedido.id)/fechar" -Headers $headers
# Verificar: mesa voltou para livre, estoque baixado
```

### Para avancar da Fase 3 para a Fase 4 (Fiscal Saida)

**Testes:**
- [ ] `financeiroService.test.js` >= 80%
- [ ] Integracao: confirmar NF-e → conta a pagar gerada automaticamente
- [ ] Integracao: fechar pedido → conta a receber gerada automaticamente

**Endpoints funcionando:**
```powershell
# Contas a pagar
Invoke-RestMethod -Method GET -Uri "http://localhost:3000/api/financeiro/contas-pagar" -Headers $headers

# Fluxo de caixa
Invoke-RestMethod -Method GET -Uri "http://localhost:3000/api/financeiro/fluxo-caixa?inicio=2026-05-01&fim=2026-05-31" -Headers $headers
```

---

## BUGS CONHECIDOS / PENDENCIAS TECNICAS

| ID | Descricao                                                                     | Impacto       | Status      |
|----|-------------------------------------------------------------------------------|---------------|-------------|
| B1 | `purchaseOrderService.js`: state machine usa 'sent'/'confirmed'/'received'/'cancelled' mas a migration 002 tambem lista 'partial' — service nao trata 'partial' | Medio | Pendente |
| B2 | `invoice.service.js:confirmarNfe()` nao gera movimentacao de estoque nem conta a pagar — essas integracoes serao adicionadas nas Fases 1 e 3 | Alto | Pendente (intencional — aguarda Fase 1) |
| B3 | Tabela `products` (compras, UUID) e tabela `produtos` (cardapio, SERIAL) sao entidades distintas. PDV usa `produtos`; estoque de compras usa `products`. Garantir que nenhum codigo confunda as duas | Alto | Atencao permanente |
| B4 | `start.ps1` pode ter referencias a docker-compose (legado) — verificar e limpar | Baixo | Pendente |
| B5 | Nenhuma rota tem controle de perfil (apenas autenticacao). Rota admin futura exige middleware de autorizacao por perfil | Medio | Pendente (Fase 6) |
| B6 | `purchase_order_items.description` e `invoice_items.description` sao strings livres — nao referenciam `products.id` ainda. A vinculacao acontece nos `invoice_items.product_id`. Pedidos de compra ainda nao tem referencia a produto do catalogo | Medio | Pendente (avaliar na Fase 1) |

---

## HISTORICO DE FASES CONCLUIDAS

| Fase | Nome                     | Concluida em | Observacoes                                    |
|------|--------------------------|--------------|------------------------------------------------|
| —    | Setup inicial + Auth      | Pre-plano    | JWT, bcryptjs, middleware                      |
| —    | Modulo Compras            | Pre-plano    | PO state machine, recebimentos                 |
| —    | NF-e entrada              | Pre-plano    | Parser XML, invoice + invoice_items            |
| —    | CRM completo              | Pre-plano    | Clientes, contatos, oportunidades, atividades  |
| —    | Campos fiscais customers  | Pre-plano    | IE, CNAE, regime tributario, endereco          |

---

## GUIA RAPIDO DE ARQUITETURA PARA NOVOS MODULOS

Ao criar um novo modulo, seguir sempre esta ordem:

```
1. Migration SQL (backend/database/migrations/NNN_nome.sql)
   └─ npm run db:migrate

2. Model (backend/models/nome.model.js)
   └─ Funcoes estateless: findAll, findById, create, update, delete
   └─ SQL direto via pool.query() — sem ORM

3. Service (backend/services/nome.service.js)
   └─ Logica de negocio, validacoes, estado
   └─ Chama models proprios E services de outros modulos (nunca queries diretas)
   └─ Transacoes: usar client = await pool.connect() para BEGIN/COMMIT/ROLLBACK

4. Controller (backend/controllers/nome.controller.js)
   └─ Apenas: parse req → chama service → retorna res.json()
   └─ Nao tem logica de negocio

5. Routes (backend/routes/nome.routes.js)
   └─ Define verbos HTTP e middlewares (auth obrigatorio em quase tudo)

6. Registrar em backend/routes/index.js

7. Tests (backend/tests/unit/nome.service.test.js)
   └─ Jest, mockar models com jest.mock()
   └─ Caso de sucesso + 404 + 400 + integracao minima

8. Frontend: pages/nome/, services/nome.service.js, rotas em App.jsx
```

### Padrao de transacao atomica (multiplas tabelas)

```js
// Em qualquer service que precise atomicidade:
const pool = require('../config/database');

async function operacaoAtomicaExemplo(dados, userId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const resultado1 = await client.query('INSERT INTO tabela_a ...', [dados.campo]);
    await client.query('UPDATE tabela_b SET ... WHERE ...', [resultado1.rows[0].id]);

    await client.query('COMMIT');
    return resultado1.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
```

---

## COMANDOS UTEIS DE DESENVOLVIMENTO

```powershell
# Verificar status dos servicos
Get-Service -Name "postgresql*","Redis*" | Select-Object Name, Status

# Iniciar backend em dev
cd E:\IA\meu-projeto-ia\backend; npm run dev

# Iniciar frontend em dev
cd E:\IA\meu-projeto-ia\frontend; npm run dev

# Rodar migrations
cd E:\IA\meu-projeto-ia\backend; npm run db:migrate

# Rodar seeds
cd E:\IA\meu-projeto-ia\backend; npm run db:seed

# Testes com cobertura
cd E:\IA\meu-projeto-ia\backend; npm run test:coverage

# Teste de arquivo especifico
cd E:\IA\meu-projeto-ia\backend; npm test -- nome.service.test.js

# Ver tabelas no banco (via psql)
psql -U postgres -d erp_db -c "\dt"

# Inspecionar columas de tabela especifica
psql -U postgres -d erp_db -c "\d+ purchase_orders"
```
