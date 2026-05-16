# Script PowerShell para testar TODO o setup
# Salve como: test-setup.ps1
# Execute: powershell -ExecutionPolicy Bypass -File test-setup.ps1

Write-Host "╔════════════════════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║                                                                            ║" -ForegroundColor Cyan
Write-Host "║  🔍 TESTANDO SETUP COMPLETO - TODOS OS SERVIÇOS                         ║" -ForegroundColor Cyan
Write-Host "║                                                                            ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

$passed = 0
$failed = 0

# Função para testar
function Test-Service {
    param(
        [string]$name,
        [string]$testCommand,
        [string]$successMessage = "OK"
    )
    
    Write-Host "Testing: $name" -ForegroundColor Yellow
    
    try {
        $result = Invoke-Expression $testCommand
        if ($result) {
            Write-Host "  ✅ PASSOU" -ForegroundColor Green
            $global:passed++
            return $true
        } else {
            Write-Host "  ❌ FALHOU" -ForegroundColor Red
            $global:failed++
            return $false
        }
    }
    catch {
        Write-Host "  ❌ ERRO: $_" -ForegroundColor Red
        $global:failed++
        return $false
    }
}

# ═══════════════════════════════════════════════════════════════════════════
# TESTE 1: Node.js
# ═══════════════════════════════════════════════════════════════════════════

Write-Host ""
Write-Host "1️⃣  NODE.JS" -ForegroundColor Cyan
Write-Host "─────────────────────────────────────────────────────────────────────────────" -ForegroundColor Gray

try {
    $nodeVersion = node --version
    Write-Host "  ✅ Node.js $nodeVersion instalado" -ForegroundColor Green
    $global:passed++
}
catch {
    Write-Host "  ❌ Node.js não encontrado" -ForegroundColor Red
    $global:failed++
}

try {
    $npmVersion = npm --version
    Write-Host "  ✅ npm $npmVersion instalado" -ForegroundColor Green
    $global:passed++
}
catch {
    Write-Host "  ❌ npm não encontrado" -ForegroundColor Red
    $global:failed++
}

# ═══════════════════════════════════════════════════════════════════════════
# TESTE 2: Ollama + Qwen
# ═══════════════════════════════════════════════════════════════════════════

Write-Host ""
Write-Host "2️⃣  OLLAMA + QWEN 2.5:7B" -ForegroundColor Cyan
Write-Host "─────────────────────────────────────────────────────────────────────────────" -ForegroundColor Gray

try {
    $ollamaResponse = curl -s http://localhost:11434/api/tags | ConvertFrom-Json
    
    if ($ollamaResponse.models) {
        Write-Host "  ✅ Ollama está rodando em http://localhost:11434" -ForegroundColor Green
        $global:passed++
        
        $models = $ollamaResponse.models.name -join ", "
        Write-Host "  Modelos disponíveis: $models" -ForegroundColor Cyan
        
        if ($ollamaResponse.models.name -contains "qwen2.5:7b") {
            Write-Host "  ✅ Qwen 2.5:7b está disponível" -ForegroundColor Green
            $global:passed++
        }
        else {
            Write-Host "  ⚠️  Qwen 2.5:7b NÃO está em modelos disponíveis" -ForegroundColor Yellow
            Write-Host "     Execute: ollama pull qwen2.5:7b" -ForegroundColor Yellow
            $global:failed++
        }
    }
    else {
        Write-Host "  ❌ Ollama não responde com modelos" -ForegroundColor Red
        $global:failed++
    }
}
catch {
    Write-Host "  ❌ Ollama não está rodando em http://localhost:11434" -ForegroundColor Red
    Write-Host "     Execute em terminal separado: ollama serve" -ForegroundColor Yellow
    $global:failed += 2
}

# ═══════════════════════════════════════════════════════════════════════════
# TESTE 3: Backend
# ═══════════════════════════════════════════════════════════════════════════

Write-Host ""
Write-Host "3️⃣  BACKEND NODE.JS (PORTA 3000)" -ForegroundColor Cyan
Write-Host "─────────────────────────────────────────────────────────────────────────────" -ForegroundColor Gray

try {
    $backendResponse = curl -s http://localhost:3000/health | ConvertFrom-Json
    
    if ($backendResponse.status -eq "OK") {
        Write-Host "  ✅ Backend está rodando em http://localhost:3000" -ForegroundColor Green
        Write-Host "  Status: $($backendResponse.status)" -ForegroundColor Cyan
        Write-Host "  Uptime: $([math]::Round($backendResponse.uptime, 2)) segundos" -ForegroundColor Cyan
        $global:passed++
    }
    else {
        Write-Host "  ❌ Backend respondeu mas status não é OK" -ForegroundColor Red
        $global:failed++
    }
}
catch {
    Write-Host "  ❌ Backend não está rodando em http://localhost:3000" -ForegroundColor Red
    Write-Host "     Execute em terminal: cd backend ; npm run dev" -ForegroundColor Yellow
    $global:failed++
}

# ═══════════════════════════════════════════════════════════════════════════
# TESTE 4: Frontend
# ═══════════════════════════════════════════════════════════════════════════

Write-Host ""
Write-Host "4️⃣  FRONTEND REACT (PORTA 5173)" -ForegroundColor Cyan
Write-Host "─────────────────────────────────────────────────────────────────────────────" -ForegroundColor Gray

try {
    $frontendResponse = curl -s http://localhost:5173
    
    if ($frontendResponse.Length -gt 0) {
        Write-Host "  ✅ Frontend está rodando em http://localhost:5173" -ForegroundColor Green
        Write-Host "  Resposta: $($frontendResponse.Length) bytes" -ForegroundColor Cyan
        $global:passed++
    }
    else {
        Write-Host "  ❌ Frontend não retornou conteúdo" -ForegroundColor Red
        $global:failed++
    }
}
catch {
    Write-Host "  ❌ Frontend não está rodando em http://localhost:5173" -ForegroundColor Red
    Write-Host "     Execute em terminal: cd frontend ; npm run dev" -ForegroundColor Yellow
    $global:failed++
}

# ═══════════════════════════════════════════════════════════════════════════
# TESTE 5: PostgreSQL
# ═══════════════════════════════════════════════════════════════════════════

Write-Host ""
Write-Host "5️⃣  POSTGRESQL (PORTA 5432)" -ForegroundColor Cyan
Write-Host "─────────────────────────────────────────────────────────────────────────────" -ForegroundColor Gray

try {
    $pgVersion = psql -U postgres -d erp_db -c "SELECT version();" 2>&1
    
    if ($pgVersion -match "PostgreSQL") {
        Write-Host "  ✅ PostgreSQL está rodando" -ForegroundColor Green
        Write-Host "  Banco 'erp_db' conectado" -ForegroundColor Cyan
        $global:passed++
        
        # Verificar tabelas
        try {
            $tables = psql -U postgres -d erp_db -c "\dt" 2>&1
            if ($tables -match "rows|schemaname") {
                Write-Host "  ✅ Tabelas encontradas no banco" -ForegroundColor Green
                $global:passed++
            }
            else {
                Write-Host "  ⚠️  Nenhuma tabela encontrada (banco vazio)" -ForegroundColor Yellow
            }
        }
        catch {
            Write-Host "  ⚠️  Não conseguiu verificar tabelas" -ForegroundColor Yellow
        }
    }
    else {
        Write-Host "  ❌ PostgreSQL não respondeu corretamente" -ForegroundColor Red
        $global:failed++
    }
}
catch {
    Write-Host "  ❌ PostgreSQL não está acessível" -ForegroundColor Red
    Write-Host "     Verifique se está rodando: psql -U postgres" -ForegroundColor Yellow
    $global:failed += 2
}

# ═══════════════════════════════════════════════════════════════════════════
# TESTE 6: Git
# ═══════════════════════════════════════════════════════════════════════════

Write-Host ""
Write-Host "6️⃣  GIT (VERSIONAMENTO)" -ForegroundColor Cyan
Write-Host "─────────────────────────────────────────────────────────────────────────────" -ForegroundColor Gray

try {
    $gitVersion = git --version
    Write-Host "  ✅ $gitVersion instalado" -ForegroundColor Green
    $global:passed++
}
catch {
    Write-Host "  ❌ Git não encontrado" -ForegroundColor Red
    $global:failed++
}

# ═══════════════════════════════════════════════════════════════════════════
# RESUMO
# ═══════════════════════════════════════════════════════════════════════════

Write-Host ""
Write-Host "╔════════════════════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║                         RESUMO DO TESTE                                   ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

$totalTests = $passed + $failed
$passPercentage = [math]::Round(($passed / $totalTests) * 100, 0)

Write-Host "Testes executados: $totalTests" -ForegroundColor Cyan
Write-Host "✅ Passou: $passed" -ForegroundColor Green
Write-Host "❌ Falhou: $failed" -ForegroundColor Red
Write-Host "Taxa de sucesso: $passPercentage%" -ForegroundColor Cyan
Write-Host ""

if ($failed -eq 0) {
    Write-Host "🎉 TUDO FUNCIONANDO PERFEITAMENTE!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Seu setup está 100% pronto para desenvolvimento!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Você pode:" -ForegroundColor Cyan
    Write-Host "  • Usar Aider com Qwen 2.5:7b para programação" -ForegroundColor Cyan
    Write-Host "  • Usar Claude Code no VS Code" -ForegroundColor Cyan
    Write-Host "  • Acessar http://localhost:5173 para o ERP" -ForegroundColor Cyan
    Write-Host "  • Rodar testes com npm test" -ForegroundColor Cyan
    Write-Host ""
}
else {
    Write-Host "⚠️  ALGUNS SERVIÇOS NÃO ESTÃO FUNCIONANDO" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Serviços com problemas:" -ForegroundColor Yellow
    Write-Host "  Verifique os testes acima (❌) para mais detalhes" -ForegroundColor Yellow
    Write-Host "  Veja o arquivo VERIFICAR_SETUP_COMPLETO.txt para soluções" -ForegroundColor Yellow
    Write-Host ""
}

Write-Host "═════════════════════════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""

Read-Host "Pressione Enter para fechar"