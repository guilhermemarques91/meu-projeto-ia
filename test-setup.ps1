# Codificação garantida para o PowerShell do Windows
$OutputEncoding = [System.Text.Encoding]::UTF8

Clear-Host
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "         TESTANDO SETUP DO ERP MODULAR            " -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

$Passou = 0
$Falhou = 0

# 1. TESTE NODE.JS
Write-Host "`n[1] VERIFICANDO NODE.JS & NPM..." -ForegroundColor Yellow
try {
    $nodeVer = node -v 2>$null
    $npmVer = npm -v 2>$null
    if ($nodeVer) {
        Write-Host "  ✔ Node.js ($nodeVer) instalado." -ForegroundColor Green
        $Passou++
    } else {
        Write-Host "  ✖ Node.js não encontrado." -ForegroundColor Red
        $Falhou++
    }
} catch {
    Write-Host "  ✖ Erro ao testar Node.js." -ForegroundColor Red
    $Falhou++
}

# 2. TESTE OLLAMA
Write-Host "`n[2] VERIFICANDO OLLAMA (MODELO LOCAL)..." -ForegroundColor Yellow
try {
    $ollamaCheck = curl.exe -s http://localhost:11434/api/tags 2>$null
    if ($ollamaCheck -match "qwen") {
        Write-Host "  ✔ Ollama está online com o Qwen carregado." -ForegroundColor Green
        $Passou++
    } elseif ($ollamaCheck) {
        Write-Host "  ✔ Ollama está online (mas confira se o qwen2.5-coder está baixado)." -ForegroundColor Green
        $Passou++
    } else {
        Write-Host "  ✖ Ollama não está respondendo na porta 11434. Execute 'ollama serve'." -ForegroundColor Red
        $Falhou++
    }
} catch {
    Write-Host "  ✖ Erro ao testar Ollama." -ForegroundColor Red
    $Falhou++
}

# 3. TESTE BACKEND (PORTA 3000)
Write-Host "`n[3] VERIFICANDO BACKEND NODE.JS (PORTA 3000)..." -ForegroundColor Yellow
try {
    $backCheck = curl.exe -s -I http://localhost:3000 2>$null
    if ($backCheck) {
        Write-Host "  ✔ Backend rodando em http://localhost:3000" -ForegroundColor Green
        $Passou++
    } else {
        Write-Host "  ✖ Backend offline. Execute: cd backend ; npm run dev" -ForegroundColor Red
        $Falhou++
    }
} catch {
    Write-Host "  ✖ Erro ao conectar no Backend." -ForegroundColor Red
    $Falhou++
}

# 4. TESTE FRONTEND (PORTA 5173)
Write-Host "`n[4] VERIFICANDO FRONTEND REACT (PORTA 5173)..." -ForegroundColor Yellow
try {
    $frontCheck = curl.exe -s -I http://localhost:5173 2>$null
    if ($frontCheck) {
        Write-Host "  ✔ Frontend rodando em http://localhost:5173" -ForegroundColor Green
        $Passou++
    } else {
        Write-Host "  ✖ Frontend offline. Execute: cd frontend ; npm run dev" -ForegroundColor Red
        $Falhou++
    }
} catch {
    Write-Host "  ✖ Erro ao conectar no Frontend." -ForegroundColor Red
    $Falhou++
}

# 5. TESTE POSTGRESQL (PORTA 5432)
Write-Host "`n[5] VERIFICANDO POSTGRESQL (PORTA 5432)..." -ForegroundColor Yellow
try {
    $portCheck = Test-NetConnection -ComputerName localhost -Port 5432 -InformationLevel Quiet 2>$null
    if ($portCheck -eq $true) {
        Write-Host "  ✔ PostgreSQL ativo na porta 5432." -ForegroundColor Green
        $Passou++
    } else {
        Write-Host "  ✖ PostgreSQL inacessível na porta 5432. Verifique o serviço." -ForegroundColor Red
        $Falhou++
    }
} catch {
    Write-Host "  ✖ Erro ao testar porta do PostgreSQL." -ForegroundColor Red
    $Falhou++
}

# RESUMO FINAL
Write-Host "`n==================================================" -ForegroundColor Cyan
Write-Host "                 RESUMO DO TESTE                  " -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  Sucessos: $Passou" -ForegroundColor Green
Write-Host "  Falhas:   $Falhou" -ForegroundColor Red
Write-Host "==================================================" -ForegroundColor Cyan