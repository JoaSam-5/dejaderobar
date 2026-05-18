# Script para descargar y configurar Node.js portátil en el espacio de trabajo
$ErrorActionPreference = "Stop"

$workspaceDir = "c:\Users\Windows 10 Pro 2026\Desktop\Deja de robarme"
$zipUrl = "https://nodejs.org/dist/v20.19.2/node-v20.19.2-win-x64.zip"
$zipFile = Join-Path $workspaceDir "node-portable.zip"
$tempExtractDir = Join-Path $workspaceDir "node-temp"
$targetDir = Join-Path $workspaceDir ".node-portable"

# Asegurar que el directorio de trabajo existe
if (-not (Test-Path $workspaceDir)) {
    New-Item -ItemType Directory -Path $workspaceDir -Force | Out-Null
}

# 1. Descargar Node.js Portátil
if (Test-Path $targetDir) {
    Write-Host "Node.js portátil ya existe en $targetDir. Saltando descarga." -ForegroundColor Green
} else {
    Write-Host "Descargando Node.js v20.19.2 portátil desde $zipUrl..." -ForegroundColor Cyan
    Invoke-WebRequest -Uri $zipUrl -OutFile $zipFile -UseBasicParsing
    
    # 2. Extraer el archivo Zip
    Write-Host "Extrayendo archivos..." -ForegroundColor Cyan
    if (Test-Path $tempExtractDir) { Remove-Item -Recururse -Force $tempExtractDir | Out-Null }
    New-Item -ItemType Directory -Path $tempExtractDir -Force | Out-Null
    
    Expand-Archive -Path $zipFile -DestinationPath $tempExtractDir
    
    # 3. Mover a la carpeta de destino definitiva
    Write-Host "Configurando carpeta final..." -ForegroundColor Cyan
    $subDir = Get-ChildItem -Path $tempExtractDir | Select-Object -First 1
    Move-Item -Path $subDir.FullName -Destination $targetDir
    
    # Limpieza
    Remove-Item -Force $zipFile | Out-Null
    Remove-Item -Recurse -Force $tempExtractDir | Out-Null
    Write-Host "Instalación completada con éxito." -ForegroundColor Green
}

# 4. Verificar instalación
$nodeExe = Join-Path $targetDir "node.exe"
$npmCmd = Join-Path $targetDir "npm.cmd"

if (Test-Path $nodeExe) {
    $nodeVersion = & $nodeExe -v
    $npmVersion = & $npmCmd -v
    Write-Host "Node.js versión: $nodeVersion" -ForegroundColor Green
    Write-Host "npm versión: $npmVersion" -ForegroundColor Green
} else {
    Write-Error "Error: No se pudo configurar el ejecutable de Node.js en $nodeExe"
}
