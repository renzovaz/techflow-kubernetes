# Constrói as três versões da imagem e carrega no Minikube (Windows PowerShell).
#   1.0.0      -> versão inicial (azul)
#   2.0.0      -> nova versão (verde)
#   3.0.0-bug  -> versão com defeito proposital (readiness falha)
$ErrorActionPreference = "Stop"
Push-Location (Join-Path $PSScriptRoot "..\app")
try {
  docker build -t techflow-portal:1.0.0 --build-arg APP_VERSION=1.0.0 .
  docker build -t techflow-portal:2.0.0 --build-arg APP_VERSION=2.0.0 .
  docker build -t techflow-portal:3.0.0-bug --build-arg APP_VERSION=3.0.0-bug --build-arg APP_BROKEN=true .
  foreach ($tag in "1.0.0", "2.0.0", "3.0.0-bug") {
    Write-Host ">> carregando techflow-portal:$tag no Minikube"
    minikube image load "techflow-portal:$tag"
  }
  minikube image ls | Select-String techflow-portal
} finally { Pop-Location }
