import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login               from './pages/Login';
import Dashboard           from './pages/Dashboard';
import ComprasList         from './pages/compras/ComprasList';
import ComprasForm         from './pages/compras/ComprasForm';
import ComprasDetalhes     from './pages/compras/ComprasDetalhes';
import NotaFiscalList      from './pages/compras/NotaFiscalList';
import NotaFiscalEntrada   from './pages/compras/NotaFiscalEntrada';
import NotaFiscalDetalhes  from './pages/compras/NotaFiscalDetalhes';
import EstoqueList         from './pages/estoque/EstoqueList';
import EstoqueMovimentacoes from './pages/estoque/EstoqueMovimentacoes';
import EstoqueAlertas      from './pages/estoque/EstoqueAlertas';
import CustomersList       from './pages/crm/CustomersList';
import CustomerForm        from './pages/crm/CustomerForm';
import CustomerDetails     from './pages/crm/CustomerDetails';
import OpportunitiesKanban from './pages/crm/OpportunitiesKanban';
import OpportunityForm     from './pages/crm/OpportunityForm';
import OpportunityDetails  from './pages/crm/OpportunityDetails';
import ActivitiesList      from './pages/crm/ActivitiesList';
import ActivityForm        from './pages/crm/ActivityForm';
import FornecedoresList    from './pages/fornecedores/FornecedoresList';
import FornecedorForm      from './pages/fornecedores/FornecedorForm';
import FornecedorDetalhes  from './pages/fornecedores/FornecedorDetalhes';
import PrivateRoute        from './components/PrivateRoute';
import AiChat              from './components/AiChat';
import AuthInterceptor     from './components/AuthInterceptor';

function Private({ children }) {
  return <PrivateRoute>{children}</PrivateRoute>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthInterceptor>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route path="/dashboard" element={<Private><Dashboard /></Private>} />

          {/* Módulo Compras */}
          <Route path="/compras"                  element={<Private><ComprasList /></Private>} />
          <Route path="/compras/nova"             element={<Private><ComprasForm /></Private>} />
          <Route path="/compras/notas"            element={<Private><NotaFiscalList /></Private>} />
          <Route path="/compras/notas/entrada"    element={<Private><NotaFiscalEntrada /></Private>} />
          <Route path="/compras/notas/:id"        element={<Private><NotaFiscalDetalhes /></Private>} />
          <Route path="/compras/:id"              element={<Private><ComprasDetalhes /></Private>} />

          {/* Módulo Fornecedores */}
          <Route path="/fornecedores"            element={<Private><FornecedoresList /></Private>} />
          <Route path="/fornecedores/novo"       element={<Private><FornecedorForm /></Private>} />
          <Route path="/fornecedores/:id"        element={<Private><FornecedorDetalhes /></Private>} />
          <Route path="/fornecedores/:id/editar" element={<Private><FornecedorForm /></Private>} />

          {/* Módulo Estoque */}
          <Route path="/estoque"               element={<Private><EstoqueList /></Private>} />
          <Route path="/estoque/movimentacoes" element={<Private><EstoqueMovimentacoes /></Private>} />
          <Route path="/estoque/alertas"       element={<Private><EstoqueAlertas /></Private>} />

          {/* Módulo CRM */}
          <Route path="/crm/clientes"                element={<Private><CustomersList /></Private>} />
          <Route path="/crm/clientes/novo"           element={<Private><CustomerForm /></Private>} />
          <Route path="/crm/clientes/:id"            element={<Private><CustomerDetails /></Private>} />
          <Route path="/crm/clientes/:id/editar"     element={<Private><CustomerForm /></Private>} />
          <Route path="/crm/oportunidades"           element={<Private><OpportunitiesKanban /></Private>} />
          <Route path="/crm/oportunidades/nova"      element={<Private><OpportunityForm /></Private>} />
          <Route path="/crm/oportunidades/:id"       element={<Private><OpportunityDetails /></Private>} />
          <Route path="/crm/oportunidades/:id/editar" element={<Private><OpportunityForm /></Private>} />
          <Route path="/crm/atividades"              element={<Private><ActivitiesList /></Private>} />
          <Route path="/crm/atividades/nova"         element={<Private><ActivityForm /></Private>} />

          <Route path="/"  element={<Navigate to="/dashboard" replace />} />
          <Route path="*"  element={<Navigate to="/dashboard" replace />} />
        </Routes>

        {/* Assistente IA — disponível em todas as páginas autenticadas */}
        <AiChat />
      </AuthInterceptor>
    </BrowserRouter>
  );
}
