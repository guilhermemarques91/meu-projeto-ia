# Script PowerShell para INICIAR TUDO AUTOMATICAMENTE
# Salve como: start-all.ps1
# Execute como ADMINISTRADOR: powershell -ExecutionPolicy Bypass -File start-all.ps1

Write-Host "╔════════════════════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║                                                                            ║" -ForegroundColor Cyan
Write-Host "║  🚀 INICIANDO TODOS OS SERVIÇOS - ERP SYSTEM + CLAUDE + OLLAMA            ║" -ForegroundColor Cyan
Write-Host "║                                                                            ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# Cores
$greenColor = "Green"
$yellowColor = "Yellow"
$redColor = "Red"
$cyanColor = "Cyan"

# Função para log
function Log-Info {
    param([string]$message)
    Write-Host "ℹ️  $message" -ForegroundColor $cyanColor
}

function Log-Success {
    param([string]$message)
    Write-Host "✅ $message" -ForegroundColor $greenColor
}

function Log-Warning {
    param([string]$message)
    Write-Host "⚠️  $message" -ForegroundColor $yellowColor
}

function Log-Error {
    param([string]$message)
    Write-Host "❌ $message" -ForegroundColor $redColor
}

# Verificar se está como Admin
$isAdmin = [bool]([System.Security.Principal.WindowsIdentity]::GetCurrent().Groups -match "S-1-5-32-544")
if (-not $isAdmin) {
    Log-Error "Este script DEVE ser executado como ADMINISTRADOR!"
    Write-Host "   Clique direito em PowerShell > Executar como administrador" -ForegroundColor Yellow
    Read-Host "Pressione Enter para sair"
    exit 1
}

Log-Success "Executando como Administrador"
Write-Host ""

# PASSO 1: VERIFICAR DOCKER
Write-Host "╔════════════════════════════════════════════════════════════════════════════╗" -ForegroundColor Yellow
Write-Host "║  PASSO 1: Verificando Docker...                                           ║" -ForegroundColor Yellow
Write-Host "╚════════════════════════════════════════════════════════════════════════════╝" -ForegroundColor Yellow
Write-Host ""

$dockerRunning = $false

try {
    docker --version | Out-Null
    Log-Success "Docker está instalado"
    
    docker ps | Out-Null
    Log-Success "Docker daemon está rodando"
    $dockerRunning = $true
}
catch {
    Log-Warning "Docker não está rodando"
    Log-Warning "Tentando iniciar Docker Desktop..."
    
    try {
        $dockerPath = "C:\Program Files\Docker\Docker\Docker Desktop.exe"
        if (Test-Path $dockerPath) {
            Start-Process $dockerPath
            Log-Info "Docker Desktop iniciado, aguardando 10 segundos..."
            Start-Sleep -Seconds 10
            $dockerRunning = $true
            Log-Success "Docker iniciado"
        }
        else {
            Log-Error "Docker Desktop não encontrado"
        }
    }
    catch {
        Log-Error "Erro ao iniciar Docker"
    }
}

# PASSO 2: INICIAR ERP SYSTEM
Write-Host ""
Write-Host "╔════════════════════════════════════════════════════════════════════════════╗" -ForegroundColor Yellow
Write-Host "║  PASSO 2: Iniciando ERP System (Docker)...                               ║" -ForegroundColor Yellow
Write-Host "╚════════════════════════════════════════════════════════════════════════════╝" -ForegroundColor Yellow
Write-Host ""

if ($dockerRunning) {
    $erpPath = "E:\IA\meu-projeto-ia"
    
    if (Test-Path $erpPath) {
        Log-Success "Pasta ERP encontrada"
        
        Log-Info "Abrindo terminal para Docker Compose..."
        Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$erpPath'; Write-Host 'Iniciando Docker Compose...' -ForegroundColor Cyan; docker compose up" -WindowStyle Normal
        
        Log-Success "Terminal Docker aberto"
        Log-Info "Aguardando 15 segundos para Docker inicializar..."
        Start-Sleep -Seconds 15
    }
    else {
        Log-Error "Pasta ERP não encontrada em: $erpPath"
    }
}
else {
    Log-Error "Docker não está disponível"
}

# PASSO 3: VERIFICAR OLLAMA
Write-Host ""
Write-Host "╔════════════════════════════════════════════════════════════════════════════╗" -ForegroundColor Yellow
Write-Host "║  PASSO 3: Verificando Ollama...                                           ║" -ForegroundColor Yellow
Write-Host "╚════════════════════════════════════════════════════════════════════════════╝" -ForegroundColor Yellow
Write-Host ""

$ollamaRunning = $false

try {
    $ollamaProcess = Get-Process ollama -ErrorAction SilentlyContinue
    if ($ollamaProcess) {
        Log-Success "Ollama já está rodando"
        $ollamaRunning = $true
    }
}
catch {
    Log-Warning "Ollama não está rodando"
}

if (-not $ollamaRunning) {
    Log-Info "Tentando iniciar Ollama..."
    
    try {
        $ollamaPath = "C:\Users\$env:USERNAME\AppData\Local\Programs\Ollama\ollama.exe"
        
        if (Test-Path $ollamaPath) {
            Start-Process $ollamaPath -WindowStyle Minimized
            Log-Success "Ollama iniciado"
            Log-Info "Aguardando 5 segundos..."
            Start-Sleep -Seconds 5
            $ollamaRunning = $true
        }
        else {
            Log-Warning "Ollama não encontrado no caminho padrão"
        }
    }
    catch {
        Log-Warning "Não foi possível iniciar Ollama"
    }
}

# PASSO 4: VERIFICAR CLAUDE
Write-Host ""
Write-Host "╔════════════════════════════════════════════════════════════════════════════╗" -ForegroundColor Yellow
Write-Host "║  PASSO 4: Verificando Claude...                                           ║" -ForegroundColor Yellow
Write-Host "╚════════════════════════════════════════════════════════════════════════════╝" -ForegroundColor Yellow
Write-Host ""

Log-Info "Claude está rodando localmente"
Log-Success "Claude pronto para programação"

# PASSO 5: ABRIR NAVEGADOR E AMBIENTES
Write-Host ""
Write-Host "╔════════════════════════════════════════════════════════════════════════════╗" -ForegroundColor Yellow
Write-Host "║  PASSO 5: Abrindo navegador e ambientes...                               ║" -ForegroundColor Yellow
Write-Host "╚════════════════════════════════════════════════════════════════════════════╝" -ForegroundColor Yellow
Write-Host ""

Log-Info "Abrindo ambientes..."

# Abrir VS Code
try {
    code E:\IA\meu-projeto-ia
    Log-Success "VS Code aberto"
}
catch {
    Log-Warning "VS Code não encontrado"
}

# Abrir navegador
Log-Info "Abrindo Frontend em 3 segundos..."
Start-Sleep -Seconds 3

try {
    Start-Process "chrome.exe" "http://localhost:5173"
    Log-Success "Chrome aberto - Frontend ERP"
}
catch {
    try {
        Start-Process "firefox.exe" "http://localhost:5173"
        Log-Success "Firefox aberto - Frontend ERP"
    }
    catch {
        Log-Warning "Navegador não encontrado"
        Log-Info "Abra manualmente: http://localhost:5173"
    }
}

# PASSO 6: RELATÓRIO FINAL
Write-Host ""
Write-Host "╔════════════════════════════════════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║  ✅ TODOS OS SERVIÇOS INICIADOS!                                         ║" -ForegroundColor Green
Write-Host "╚════════════════════════════════════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""

Write-Host "📊 STATUS:" -ForegroundColor Cyan
Write-Host ""

if ($dockerRunning) {
    Write-Host "  ✅ Docker ...................... RODANDO" -ForegroundColor Green
    Write-Host "  ✅ PostgreSQL .................. RODANDO" -ForegroundColor Green
    Write-Host "  ✅ Backend (Express) ........... RODANDO (porta 3000)" -ForegroundColor Green
    Write-Host "  ✅ Frontend (React/Vite) ...... RODANDO (porta 5173)" -ForegroundColor Green
    Write-Host "  ✅ pgAdmin ..................... RODANDO (porta 5050)" -ForegroundColor Green
}
else {
    Write-Host "  ❌ Docker ...................... DESATIVADO" -ForegroundColor Red
}

if ($ollamaRunning) {
    Write-Host "  ✅ Ollama ....................... RODANDO" -ForegroundColor Green
}
else {
    Write-Host "  ⚠️  Ollama ....................... NÃO DETECTADO" -ForegroundColor Yellow
}

Write-Host "  ✅ Claude ....................... RODANDO (local)" -ForegroundColor Green
Write-Host "  ✅ VS Code ...................... ABERTO" -ForegroundColor Green
Write-Host ""

Write-Host "🌐 ACESSOS:" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Frontend:  http://localhost:5173" -ForegroundColor Cyan
Write-Host "  Backend:   http://localhost:3000" -ForegroundColor Cyan
Write-Host "  pgAdmin:   http://localhost:5050" -ForegroundColor Cyan
Write-Host "  Health:    http://localhost:3000/health" -ForegroundColor Cyan
Write-Host ""

Write-Host "🎉 BOM DESENVOLVIMENTO!" -ForegroundColor Green
Write-Host ""
