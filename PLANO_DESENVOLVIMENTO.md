# PLANO DE DESENVOLVIMENTO — ERP Restaurante/Negócio

> Versão: 1.0 — Gerado em 2026-05-22
> Maintainer: Gui Marques
> Stack: Node.js + Express · PostgreSQL (nativo Windows) · Redis · React + Vite · Ollama

---

## Visão Geral do Sistema

Este ERP integra gestão operacional (cardápio, mesas, pedidos), compras, estoque, financeiro e fiscal em um único sistema coeso. Os módulos se comunicam exclusivamente via **service layer** — nunca por queries diretas na tabela de outro módulo.

### Dados Mestres (compartilhados por todos os módulos)

| Dado mestre   | Tabela principal | Módulo proprietário      |
|---------------|-----------------|--------------------------|
| Produtos      | `products`      | Catálogo / Estoque       |
| Fornecedores  | `suppliers`     | Compras                  |
| Clientes      | `customers`     | CRM                      |
| Usuários      | `users`         | Auth / Admin             |

---

## Diagrama de Dependências entre Módulos

```
                        ┌─────────────┐
                        │    AUTH     │
                        │  (users)    │
                        └──────┬──────┘
                               │ req.user injetado por middleware
            ┌──────────────────┼──────────────────────────────┐
            │                  │                              │
     ┌──────▼──────┐   ┌───────▼──────┐            ┌─────────▼────────┐
     │   COMPRAS   │   │    CRM       │            │   PDV / PEDIDOS  │
     │  (purchase  │   │ (customers,  │            │  (mesas, pedidos,│
     │   orders,   │   │  contacts,   │            │   pedido_itens)  │
     │  receipts)  │   │  opps, acts) │            └─────────┬────────┘
     └──────┬──────┘   └──────────────┘                     │
            │ confirma NF-e                                  │ fecha pedido
            │ cria conta a pagar                             │ baixa estoque
            ▼                                                ▼
     ┌─────────────┐◄──────────────────────────────┌────────────────┐
     │   ESTOQUE   │                               │   FINANCEIRO   │
     │ (produtos:  │  expõe saldo para Dashboard   │ (contas pagar, │
     │  estoque_   │  e PDV                        │  contas receber│
     │  atual)     │                               │  fluxo caixa)  │
     └──────┬──────┘                               └───────┬────────┘
            │ saldo atual de produtos                      │ baixas/recebimentos
            ▼                                              ▼
     ┌─────────────────────────────────────────────────────────────┐
     │                    RELATÓRIOS                               │
     │  (consolida: vendas, estoque, financeiro, fiscal, CRM)      │
     └─────────────────────────────────────────────────────────────┘
            │                              │
     ┌──────▼──────┐               ┌───────▼──────┐
     │   FISCAL    │               │  DASHBOARD   │
     │  SAÍDA      │               │  (KPIs, gráf)│
     │ (NFC-e,     │               └──────────────┘
     │  NF-e emit) │
     └─────────────┘

DADOS MESTRES (usados por todos):
  [Produtos] ──► Compras, Estoque, PDV, Fiscal
  [Fornecedores] ──► Compras, NF-e entrada
  [Clientes] ──► CRM, Fiscal saída, Financeiro
```

---

## Tabela Geral de Fases

| #  | Fase                             | Status        | Prioridade |
|----|----------------------------------|---------------|------------|
| 0  | Cobertura de testes (módulos existentes) | [x] concluído (2026-05-22) | Alta |
| 1  | Estoque                          | [x] concluído (2026-05-22) | Alta       |
| 2  | PDV / Pedidos / Mesas            | [~] próxima   | Alta       |
| 3  | Financeiro                       | [ ] pendente  | Alta       |
| 4  | Fiscal Saída (NFC-e / NF-e)      | [ ] pendente  | Média      |
| 5  | Relatórios Consolidados          | [ ] pendente  | Média      |
| 6  | Admin / Gestão de Usuários       | [ ] pendente  | Baixa      |

---

## FASE 0 — Cobertura de Testes dos Módulos Existentes

**Objetivo:** Garantir que os módulos já implementados tenham cobertura mínima de 80% antes de construir sobre eles. Sem testes, integrações futuras introduzem regressões silenciosas.

### Módulos a cobrir

| Módulo               | Arquivos de teste a criar                                   |
|----------------------|-------------------------------------------------------------|
| Auth                 | `auth.service.test.js` (já existe — verificar cobertura)   |
| Compras / PO         | `purchaseOrder.service.test.js` (já existe — verificar)    |
| Purchase Receipts    | `purchaseReceipt.service.test.js`                          |
| Produtos             | `product.service.test.js`                                  |
| Fornecedores         | `supplier.service.test.js`                                 |
| NF-e entrada         | `invoice.service.test.js`, `nfe.service.test.js`           |
| CRM — Clientes       | `customer.service.test.js`                                 |
| CRM — Oportunidades  | `opportunity.service.test.js`                              |
| CRM — Atividades     | `activity.service.test.js`                                 |

### Checklist de testes — FASE 0

- [ ] `npm run test:coverage` no backend passa com >= 80% em lines, functions, branches
- [ ] Todos os services têm pelo menos: caso de sucesso, caso not-found (404), caso de validação (400)
- [ ] `nfe.service.test.js` cobre parseNfe() com XML válido, inválido e ausência de infNFe
- [ ] `purchaseOrder.service.test.js` cobre todas as transições de status (válidas e inválidas)
- [ ] `invoice.service.test.js` cobre importarNfe() — incluindo deduplicação por chave de acesso

### Critério de conclusão da Fase 0

Todos os itens do checklist marcados. `npm test` verde sem erros. Cobertura >= 80%.

---

## FASE 1 — Estoque

**Objetivo:** Implementar controle de movimentações de estoque (entradas, saídas, ajustes), integrado automaticamente com NF-e entrada (confirmação gera entrada) e PDV (fechamento de pedido gera saída).

### Mapa de integrações

| Direção   | Módulo parceiro         | Gatilho                                           |
|-----------|------------------------|---------------------------------------------------|
| Consome   | Produtos (`products`)  | Toda movimentação referencia um `product_id`      |
| Consome   | NF-e entrada (invoices)| Ao confirmar NF-e → `estoqueService.entradaNfe()` |
| Consome   | PDV / Pedidos          | Ao fechar pedido → `estoqueService.baixaPedido()` |
| Expõe     | Dashboard              | `estoqueService.getSaldo(produtoId)` → number     |
| Expõe     | PDV                    | `estoqueService.getSaldo(produtoId)` antes de vender |
| Expõe     | Relatórios             | `estoqueService.getMovimentacoes(filtros)`        |

### Arquivos a criar

**Backend:**
- `backend/database/migrations/006_estoque.sql`
- `backend/models/estoque.model.js`
- `backend/services/estoque.service.js`
- `backend/controllers/estoque.controller.js`
- `backend/routes/estoque.routes.js`
- `backend/tests/unit/estoque.service.test.js`

**Frontend:**
- `frontend/src/pages/estoque/EstoqueList.jsx`
- `frontend/src/pages/estoque/EstoqueMovimentacoes.jsx`
- `frontend/src/pages/estoque/EstoqueAlertas.jsx`
- `frontend/src/services/estoque.service.js`
- Rotas em `App.jsx`: `/estoque`, `/estoque/movimentacoes`, `/estoque/alertas`

### Schema da migration 006

```sql
CREATE TABLE IF NOT EXISTS estoque_movimentacoes (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  produto_id   UUID NOT NULL REFERENCES products(id),
  tipo         VARCHAR(10) NOT NULL CHECK (tipo IN ('entrada','saida','ajuste','perda')),
  quantidade   NUMERIC(10,3) NOT NULL,
  saldo_antes  NUMERIC(10,3) NOT NULL,
  saldo_depois NUMERIC(10,3) NOT NULL,
  origem       VARCHAR(20) CHECK (origem IN ('nfe','pedido','ajuste_manual','inventario')),
  origem_id    UUID,  -- invoice_id ou pedido_id
  observacao   TEXT,
  criado_por   INTEGER REFERENCES users(id),
  criado_em    TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_estmov_produto ON estoque_movimentacoes(produto_id);
CREATE INDEX IF NOT EXISTS idx_estmov_tipo ON estoque_movimentacoes(tipo);
CREATE INDEX IF NOT EXISTS idx_estmov_origem ON estoque_movimentacoes(origem, origem_id);
```

### Integração com NF-e (invoice.service.js — modificação)

Em `confirmarNfe()`, após `InvoiceModel.updateStatus(id, 'confirmed')`, chamar:
```js
const estoqueService = require('./estoque.service');
await estoqueService.entradaNfe(invoice.id, userId);
```

### Checklist de testes — FASE 1

- [ ] `GET /api/estoque/saldo?produto_id=X` retorna quantidade atual correta
- [ ] `POST /api/estoque/ajuste` registra movimentação tipo 'ajuste' e atualiza `products.estoque_atual` via coluna ou recalculo
- [ ] Confirmar uma NF-e gera automaticamente movimentações de entrada para cada item
- [ ] `estoqueService.getSaldo(produtoId)` retorna `number` (ou 0 se sem histórico)
- [ ] Alerta de estoque mínimo: `GET /api/estoque/alertas` retorna produtos com `estoque_atual <= estoque_minimo`
- [ ] Testes unitários: estoqueService coberto em >= 80%
- [ ] Frontend: lista de movimentações filtrável por produto/tipo/data

### Critério de conclusão da Fase 1

Todos os itens do checklist marcados. Confirmar uma NF-e no frontend gera movimentações visíveis na lista de estoque.

---

## FASE 2 — PDV / Pedidos / Mesas

**Objetivo:** Implementar o point-of-sale — gerenciamento de mesas, abertura/fechamento de pedidos, adição de itens do cardápio, state machine de pedidos, integração com estoque (baixa automática).

**Nota:** As tabelas `mesas`, `pedidos`, `pedido_itens`, `categorias`, `produtos` (cardápio) já existem na migration 001. O módulo de Produtos do backend já cobre o catálogo de compras (`products` em inglês). O cardápio usa a tabela `produtos` (em português, migration 001) — são entidades distintas.

### State machine de pedidos

```
aberto → em_preparo → pronto → entregue → fechado
  └─────────────────────────────────────► cancelado
```

### Mapa de integrações

| Direção   | Módulo parceiro            | Gatilho                                              |
|-----------|---------------------------|------------------------------------------------------|
| Consome   | Produtos/Cardápio (produtos) | Busca item pelo `produto_id` ao adicionar ao pedido |
| Consome   | Estoque                   | Ao fechar pedido → `estoqueService.baixaPedido(itens)` |
| Consome   | Financeiro                | Ao fechar pedido → `financeiroService.registrarReceita(pedido)` |
| Expõe     | Relatórios                | `pedidoService.getVendasPorPeriodo(inicio, fim)`     |
| Expõe     | Dashboard                 | Pedidos abertos, faturamento do dia                  |

### Arquivos a criar

**Backend:**
- `backend/models/mesa.model.js`
- `backend/models/pedido.model.js`
- `backend/models/pedidoItem.model.js`
- `backend/models/categoria.model.js`
- `backend/models/cardapio.model.js` (alias para produtos do cardápio)
- `backend/services/mesa.service.js`
- `backend/services/pedido.service.js`
- `backend/services/cardapio.service.js`
- `backend/controllers/mesa.controller.js`
- `backend/controllers/pedido.controller.js`
- `backend/controllers/cardapio.controller.js`
- `backend/routes/mesa.routes.js`
- `backend/routes/pedido.routes.js`
- `backend/routes/cardapio.routes.js`
- `backend/tests/unit/pedido.service.test.js`
- `backend/tests/unit/mesa.service.test.js`

**Frontend:**
- `frontend/src/pages/pdv/MesasGrid.jsx` (grid visual de mesas com status)
- `frontend/src/pages/pdv/PedidoAbrir.jsx`
- `frontend/src/pages/pdv/PedidoDetalhes.jsx`
- `frontend/src/pages/pdv/CardapioSelector.jsx`
- `frontend/src/pages/pdv/PedidoFechar.jsx`
- `frontend/src/services/pdv.service.js`
- Rotas: `/pdv`, `/pdv/mesas`, `/pdv/pedido/:id`

### Checklist de testes — FASE 2

- [ ] `GET /api/mesas` retorna todas as mesas com status atual
- [ ] `POST /api/pedidos` cria pedido vinculado à mesa, muda status da mesa para 'ocupada'
- [ ] `POST /api/pedidos/:id/itens` adiciona item, recalcula total
- [ ] Transição de status: `aberto → em_preparo` válida; `fechado → aberto` inválida (400)
- [ ] `POST /api/pedidos/:id/fechar` — baixa estoque automaticamente, registra receita no financeiro, libera mesa
- [ ] `GET /api/cardapio` retorna apenas produtos ativos com categoria
- [ ] Frontend: grade de mesas mostra ocupação em tempo real (polling ou websocket simples)
- [ ] Testes unitários: pedidoService e mesaService >= 80% cobertura

### Critério de conclusão da Fase 2

Fluxo completo: abrir pedido na mesa → adicionar itens → fechar pedido → mesa liberada → estoque baixado.

---

## FASE 3 — Financeiro

**Objetivo:** Controle de contas a pagar (geradas ao confirmar NF-e de compra), contas a receber (geradas ao fechar pedidos), caixa diário e fluxo de caixa.

### Mapa de integrações

| Direção   | Módulo parceiro            | Gatilho                                                     |
|-----------|---------------------------|-------------------------------------------------------------|
| Consome   | NF-e entrada (invoices)   | Confirmação NF-e → `financeiroService.criarContaPagar(nfe)` |
| Consome   | PDV / Pedidos             | Fechamento pedido → `financeiroService.registrarReceita(pedido)` |
| Consome   | Clientes (CRM)            | Conta a receber referencia `customer_id`                    |
| Consome   | Fornecedores              | Conta a pagar referencia `supplier_id`                      |
| Expõe     | Dashboard                 | `financeiroService.getSaldoDiario()` → saldo do dia         |
| Expõe     | Relatórios                | `financeiroService.getFluxoCaixa(inicio, fim)`              |

### Arquivos a criar

**Backend:**
- `backend/database/migrations/007_financeiro.sql`
- `backend/models/contaPagar.model.js`
- `backend/models/contaReceber.model.js`
- `backend/models/caixaDiario.model.js`
- `backend/services/financeiro.service.js`
- `backend/controllers/financeiro.controller.js`
- `backend/routes/financeiro.routes.js`
- `backend/tests/unit/financeiro.service.test.js`

**Frontend:**
- `frontend/src/pages/financeiro/ContasPagarList.jsx`
- `frontend/src/pages/financeiro/ContasReceberList.jsx`
- `frontend/src/pages/financeiro/FluxoCaixa.jsx`
- `frontend/src/pages/financeiro/CaixaDiario.jsx`
- `frontend/src/services/financeiro.service.js`
- Rotas: `/financeiro/contas-pagar`, `/financeiro/contas-receber`, `/financeiro/fluxo`, `/financeiro/caixa`

### Schema da migration 007 (resumo)

```sql
CREATE TABLE IF NOT EXISTS contas_pagar (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id  UUID REFERENCES suppliers(id),
  invoice_id   UUID REFERENCES invoices(id),
  descricao    VARCHAR(255) NOT NULL,
  valor        NUMERIC(12,2) NOT NULL,
  vencimento   DATE NOT NULL,
  status       VARCHAR(15) NOT NULL DEFAULT 'pendente'
                 CHECK (status IN ('pendente','pago','cancelado','vencido')),
  pago_em      TIMESTAMP,
  pago_por     INTEGER REFERENCES users(id),
  criado_em    TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contas_receber (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id  UUID REFERENCES customers(id),
  pedido_id    INTEGER REFERENCES pedidos(id),
  descricao    VARCHAR(255) NOT NULL,
  valor        NUMERIC(12,2) NOT NULL,
  vencimento   DATE NOT NULL,
  status       VARCHAR(15) NOT NULL DEFAULT 'pendente'
                 CHECK (status IN ('pendente','recebido','cancelado','vencido')),
  recebido_em  TIMESTAMP,
  recebido_por INTEGER REFERENCES users(id),
  criado_em    TIMESTAMP NOT NULL DEFAULT NOW()
);
```

### Checklist de testes — FASE 3

- [ ] Confirmar NF-e gera automaticamente um registro em `contas_pagar` com vencimento
- [ ] Fechar pedido gera registro em `contas_receber`
- [ ] `GET /api/financeiro/contas-pagar?status=pendente` filtra corretamente
- [ ] `POST /api/financeiro/contas-pagar/:id/pagar` muda status para 'pago', registra `pago_em`
- [ ] `GET /api/financeiro/fluxo-caixa?inicio=YYYY-MM-DD&fim=YYYY-MM-DD` retorna saldo do período
- [ ] Contas vencidas aparecem como 'vencido' ao consultar (calculado por data ou via cron/view)
- [ ] Testes unitários: financeiroService >= 80% cobertura

### Critério de conclusão da Fase 3

Ao confirmar uma NF-e, a conta a pagar aparece automaticamente no módulo financeiro. Ao fechar um pedido, o valor aparece em contas a receber.

---

## FASE 4 — Fiscal Saída (NFC-e / NF-e emissão)

**Objetivo:** Emissão de documentos fiscais de saída (NFC-e para varejo, NF-e para B2B), integração com SEFAZ via WebService, gestão de certificado digital A1.

**Aviso:** Esta fase tem complexidade técnica e tributária elevada. Exige certificado digital A1 (.pfx) válido e ambiente de homologação SEFAZ.

### Mapa de integrações

| Direção   | Módulo parceiro   | Gatilho                                              |
|-----------|------------------|------------------------------------------------------|
| Consome   | Clientes (CRM)    | NF-e saída referencia destinatário (`customer_id`)   |
| Consome   | Produtos          | Itens da nota buscam NCM, CFOP, CST de `products`    |
| Consome   | PDV / Pedidos     | Botão "Emitir NFC-e" no fechamento do pedido         |
| Consome   | Financeiro        | Emissão NF-e confirma conta a receber                |
| Expõe     | Relatórios        | `fiscalSaidaService.getDocumentosEmitidos(periodo)`  |

### Arquivos a criar

**Backend:**
- `backend/database/migrations/008_fiscal_saida.sql`
- `backend/services/fiscalSaida.service.js`
- `backend/services/sefaz.service.js` (WebService + certificado digital)
- `backend/services/danfe.service.js` (geração PDF DANFE/DANFCE)
- `backend/models/nfceSaida.model.js`
- `backend/controllers/fiscalSaida.controller.js`
- `backend/routes/fiscalSaida.routes.js`
- `backend/tests/unit/fiscalSaida.service.test.js`

**Frontend:**
- `frontend/src/pages/fiscal/NotasSaidaList.jsx`
- `frontend/src/pages/fiscal/NfceEmitir.jsx`
- `frontend/src/pages/fiscal/ConfiguracoesFiscais.jsx`
- `frontend/src/services/fiscal.service.js`

### Checklist de testes — FASE 4

- [ ] Conexão com SEFAZ homologação estabelecida (certificado A1 carregado)
- [ ] `POST /api/fiscal/nfce` gera XML NFC-e válido, assina e transmite para SEFAZ homologação
- [ ] Resposta SEFAZ autorizada: status 100 salvo, chave de acesso registrada
- [ ] Rejeições SEFAZ: código de erro retornado ao frontend com mensagem legível
- [ ] PDF DANFCE gerado e disponível para impressão
- [ ] NF-e com destinatário PJ: campos IE, regime tributário buscados de `customers`
- [ ] Cancelamento de documento fiscal dentro do prazo (24h)
- [ ] Testes unitários: cobertura dos builders XML, não dos WebServices SEFAZ (mockar)

### Critério de conclusão da Fase 4

Emitir uma NFC-e de teste em homologação com retorno "autorizado" do SEFAZ. PDF do DANFCE gerado.

---

## FASE 5 — Relatórios Consolidados

**Objetivo:** Dashboard analítico e relatórios de vendas, estoque, financeiro e fiscal. Todos os módulos devem estar funcionando antes desta fase.

### Mapa de integrações

Consome todos os módulos anteriores via suas funções de serviço. Não expõe dados para outros módulos.

### Arquivos a criar

**Backend:**
- `backend/services/relatorio.service.js` (agrega dados de todos os serviços)
- `backend/controllers/relatorio.controller.js`
- `backend/routes/relatorio.routes.js`

**Frontend:**
- `frontend/src/pages/relatorios/VendasRelatorio.jsx`
- `frontend/src/pages/relatorios/EstoqueRelatorio.jsx`
- `frontend/src/pages/relatorios/FinanceiroRelatorio.jsx`
- `frontend/src/pages/relatorios/FiscalRelatorio.jsx`
- Atualizar `frontend/src/pages/Dashboard.jsx` com KPIs em tempo real

### Checklist de testes — FASE 5

- [ ] Dashboard mostra: faturamento do dia, pedidos abertos, alertas de estoque, contas vencendo
- [ ] `GET /api/relatorios/vendas?inicio=&fim=` retorna total vendido, ticket médio, top produtos
- [ ] `GET /api/relatorios/estoque` retorna posição atual com valor em estoque
- [ ] `GET /api/relatorios/financeiro` retorna DRE simplificado (receitas - despesas)
- [ ] Exportação para CSV funcional em pelo menos um relatório

### Critério de conclusão da Fase 5

Dashboard mostra dados reais de todos os módulos. Relatório de vendas filtrável por período exportável.

---

## FASE 6 — Admin / Gestão de Usuários

**Objetivo:** CRUD de usuários, controle de perfis (admin, gerente, operador, garcom), log de auditoria visível.

### Arquivos a criar

**Backend:**
- `backend/services/user.service.js`
- `backend/controllers/user.controller.js`
- `backend/routes/user.routes.js`

**Frontend:**
- `frontend/src/pages/admin/UsersList.jsx`
- `frontend/src/pages/admin/UserForm.jsx`
- `frontend/src/pages/admin/AuditLog.jsx`

### Checklist de testes — FASE 6

- [ ] Apenas usuários com perfil 'admin' acessam rotas de gestão de usuários (middleware)
- [ ] `POST /api/users` cria usuário com senha hasheada (bcryptjs)
- [ ] `PUT /api/users/:id` não permite alterar própria senha por esta rota (requer rota separada)
- [ ] Auditoria: ações críticas registradas em `audit_logs` com user_id e IP

### Critério de conclusão da Fase 6

Admin consegue criar, editar e desativar usuários. Log de auditoria filtrável por usuário e período.

---

## Contratos de Integração

Esta seção define as interfaces públicas que cada módulo expõe para outros módulos. Ao implementar, estes contratos DEVEM ser respeitados — são o contrato entre módulos.

### estoqueService (Fase 1)

```js
// Retorna quantidade atual disponível de um produto
estoqueService.getSaldo(produtoId: UUID): Promise<number>

// Processa entrada de todos os itens de uma NF-e confirmada
estoqueService.entradaNfe(invoiceId: UUID, userId: number): Promise<void>

// Baixa estoque ao fechar pedido (array de { produto_id, quantidade })
estoqueService.baixaPedido(pedidoId: number, itens: Array<{produtoId, quantidade}>): Promise<void>

// Ajuste manual de estoque
estoqueService.ajustarEstoque(produtoId: UUID, quantidade: number, observacao: string, userId: number): Promise<void>

// Retorna produtos com saldo <= estoque_minimo
estoqueService.getAlertasEstoqueMinimo(): Promise<Array<{produto_id, nome, saldo, minimo}>>

// Retorna movimentações com filtros opcionais
estoqueService.getMovimentacoes(filtros: {produtoId?, tipo?, inicio?, fim?}): Promise<Array>
```

### pedidoService (Fase 2)

```js
// Cria pedido vinculado a uma mesa
pedidoService.abrirPedido(mesaId: number, userId: number, observacao?: string): Promise<Pedido>

// Adiciona item ao pedido (busca produto do cardápio para validar)
pedidoService.adicionarItem(pedidoId: number, produtoId: number, quantidade: number, obs?: string): Promise<PedidoItem>

// Remove item do pedido (apenas status 'aberto')
pedidoService.removerItem(pedidoId: number, itemId: number): Promise<void>

// Transiciona status (aciona efeitos colaterais conforme transição)
pedidoService.transicionarStatus(pedidoId: number, novoStatus: string, userId: number): Promise<Pedido>
// Ao fechar: chama estoqueService.baixaPedido() + financeiroService.registrarReceita()

// Retorna pedidos ativos por mesa
pedidoService.getPedidosPorMesa(mesaId: number): Promise<Array<Pedido>>
```

### financeiroService (Fase 3)

```js
// Cria conta a pagar (chamado por invoiceService ao confirmar NF-e)
financeiroService.criarContaPagar(dados: {supplierId, invoiceId, descricao, valor, vencimento}): Promise<ContaPagar>

// Registra receita de pedido (chamado por pedidoService ao fechar pedido)
financeiroService.registrarReceita(pedidoId: number, valor: number, customerId?: UUID): Promise<ContaReceber>

// Retorna saldo do dia: total recebido - total pago
financeiroService.getSaldoDiario(data?: Date): Promise<{recebido: number, pago: number, saldo: number}>

// Retorna fluxo de caixa por período
financeiroService.getFluxoCaixa(inicio: Date, fim: Date): Promise<Array<{data, entradas, saidas, saldo}>>
```

### fiscalSaidaService (Fase 4)

```js
// Emite NFC-e para pedido fechado
fiscalSaidaService.emitirNfce(pedidoId: number, userId: number): Promise<{chaveAcesso, protocolo, pdfUrl}>

// Emite NF-e de saída para cliente PJ
fiscalSaidaService.emitirNfe(dados: {customerId, itens, naturezaOp, ...}, userId: number): Promise<{chaveAcesso, protocolo}>

// Cancela documento dentro do prazo
fiscalSaidaService.cancelarDocumento(chaveAcesso: string, motivo: string, userId: number): Promise<void>
```

### relatorioService (Fase 5)

```js
// KPIs para o Dashboard
relatorioService.getKpisDashboard(): Promise<{faturamentoDia, pedidosAbertos, alertasEstoque, contasVencendo}>

// Relatório de vendas por período
relatorioService.getVendas(inicio: Date, fim: Date): Promise<{total, ticketMedio, topProdutos, porDia}>

// Posição de estoque atual com valor
relatorioService.getPosicaoEstoque(): Promise<Array<{produto, saldo, custoUnitario, valorTotal}>>
```

---

## Regras de Integração (Obrigatórias)

1. **Service layer apenas**: módulos nunca fazem query direta na tabela de outro módulo. Sempre chamam a função do service correspondente.
2. **Dados mestres por ID**: pedidos referenciam `produto_id`, nunca duplicam nome/preço no momento da venda — o preço capturado no `preco_unitario` do `pedido_itens` é o snapshot do momento, mas o produto em si não é duplicado.
3. **Efeitos colaterais no service**: ao confirmar NF-e, o `invoice.service.js` chama `estoqueService.entradaNfe()` e `financeiroService.criarContaPagar()` — não no controller.
4. **Transações atômicas**: operações que afetam múltiplas tabelas (ex: fechar pedido → baixar estoque + registrar receita) devem usar `BEGIN/COMMIT` via `pool.query()` ou client explícito do `pg`.
5. **Rollback em falha**: se `estoqueService.baixaPedido()` falhar após o pedido ser fechado, deve reverter o status do pedido.
