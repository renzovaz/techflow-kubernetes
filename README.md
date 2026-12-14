# TechFlow Portal no Kubernetes

Projeto acadêmico, disciplina de **Integração** (Engenharia de Software).
Tema: **Kubernetes: Fundamentos de Orquestração de Contêineres**, com o estudo de caso da TechFlow Solutions.

> A TechFlow Solutions é uma **empresa fictícia** (simulação acadêmica). A aplicação, as imagens Docker e os manifests são **reais** e foram testados em um cluster Minikube.

## Conteúdo

```
techflow-k8s/
├── app/                      Aplicação TechFlow Portal (Node.js sem dependências + HTML/CSS/JS)
│   ├── server.js             API: /api/info, /api/crash, /healthz, /readyz
│   ├── public/               Interface que mostra qual Pod respondeu
│   └── Dockerfile            Imagem node:22-alpine, usuário não-root
├── k8s/                      Manifests aplicados na demonstração
│   ├── 00-namespace.yaml     Namespace "techflow" (Pod Security "restricted")
│   ├── 01-configmap.yaml     Configuração não sensível
│   ├── 02-secret.yaml        Segredos (valores de EXEMPLO)
│   ├── 03-deployment.yaml    Deployment com probes, recursos, rolling update
│   ├── 04-service.yaml       Service NodePort 30080
│   └── opcional/             ingress.yaml e hpa.yaml (demonstrações extras)
├── scripts/                  build-images (.sh/.ps1) e reset.sh
├── apresentacao/index.html   Apresentação em slides (abrir no navegador)
└── docs/                     Planejamento, roteiro, guia da demo, YAML explicado, glossário, perguntas
```

## 1. Pré-requisitos

| Ferramenta | Versão testada | Para que serve |
|---|---|---|
| Docker Desktop (Windows/macOS) ou Docker Engine (Linux) | 29.x | Construir as imagens |
| Minikube | v1.39.0 | Cluster Kubernetes local (testado com Kubernetes **v1.37.0**) |
| kubectl | v1.36 ou v1.37 | Administrar o cluster |

Recomendado: 4 núcleos de CPU, 8 GB de RAM e 20 GB livres em disco.

### Instalação no Windows (PowerShell)

1. Instale e abra o **Docker Desktop** (com backend WSL 2).
2. Instale o Minikube e o kubectl:
   ```powershell
   winget install Kubernetes.minikube
   winget install Kubernetes.kubectl
   ```
   O Docker Desktop também traz um `kubectl`. Qualquer um dos dois serve.
3. Feche e abra o terminal, e confira:
   ```powershell
   docker version
   minikube version
   kubectl version --client
   ```

### Instalação no Linux / WSL

```bash
curl -LO https://github.com/kubernetes/minikube/releases/latest/download/minikube-linux-amd64
sudo install minikube-linux-amd64 /usr/local/bin/minikube
# kubectl: https://kubernetes.io/docs/tasks/tools/install-kubectl-linux/
```

## 2. Execução rápida

Rode os comandos a partir da pasta `techflow-k8s/`.

```bash
# 1) Subir o cluster
minikube start --driver=docker --cpus=2 --memory=4096

# 2) Construir as imagens 1.0.0, 2.0.0 e 3.0.0-bug e carregar no Minikube
./scripts/build-images.sh          # Linux/WSL/macOS
# .\scripts\build-images.ps1       # Windows PowerShell

# 3) Aplicar os manifests
kubectl apply -f k8s/
kubectl rollout status deployment/techflow-portal -n techflow

# 4) Abrir a aplicação (mantenha este terminal aberto)
minikube service techflow-portal -n techflow
```

O roteiro passo a passo da demonstração ao vivo está em **[docs/04-GUIA-DEMONSTRACAO.md](docs/04-GUIA-DEMONSTRACAO.md)**.

### Documentos de apoio

| Arquivo | Conteúdo |
|---|---|
| [docs/00-PESQUISA.md](docs/00-PESQUISA.md) | Pesquisa base: fundamentação teórica completa e referências |
| [docs/01-PLANEJAMENTO.md](docs/01-PLANEJAMENTO.md) | Etapa 1: título, objetivos, problema, justificativa, escopo, arquitetura, tecnologias |
| [docs/02-ROTEIRO.md](docs/02-ROTEIRO.md) | Fala sugerida para cada um dos 28 slides |
| [docs/03-GLOSSARIO.md](docs/03-GLOSSARIO.md) | Termos técnicos explicados |
| [docs/04-GUIA-DEMONSTRACAO.md](docs/04-GUIA-DEMONSTRACAO.md) | Sequência da demo ao vivo, com comandos e resultados esperados |
| [docs/05-YAML-EXPLICADO.md](docs/05-YAML-EXPLICADO.md) | Cada manifest, campo a campo |
| [docs/06-PERGUNTAS.md](docs/06-PERGUNTAS.md) | 28 perguntas prováveis, com respostas técnicas |
| [docs/07-DEMO-PASSO-A-PASSO.md](docs/07-DEMO-PASSO-A-PASSO.md) | Comandos da demo, um por vez, no Mac com o Kubernetes do Docker Desktop |
| [docs/07-DEMO-COMANDOS.txt](docs/07-DEMO-COMANDOS.txt) | Os mesmos comandos em texto puro, para copiar e colar sem erro |
| [docs/ENTREGA.md](docs/ENTREGA.md) | Ficha de entrega: links, lista de materiais e evidências |
| [docs/pdf/](docs/pdf/) | PDFs: ficha de entrega, slides (28 páginas) e documentos 02 a 06 (gerados por `scripts/gerar-pdfs.py`) |

Para abrir a apresentação, dê dois cliques em `apresentacao/index.html`. Ela funciona offline, exceto as fontes, que caem para fontes do sistema sem internet.

## 3. Rodar a aplicação sem Kubernetes (opcional)

```bash
docker run --rm -p 8080:8080 techflow-portal:1.0.0
# http://localhost:8080  -> mostra "ConfigMap não carregado" e segredos "não configurados".
# Isso ajuda a mostrar a diferença: no cluster, a configuração vem de fora da imagem.
```

## 4. Problemas comuns

| Sintoma | Causa | Solução |
|---|---|---|
| Pod em `ErrImagePull` / `ImagePullBackOff` | Imagem não foi carregada no Minikube | `minikube image load techflow-portal:1.0.0` e confirme com `minikube image ls` |
| `minikube service` abre e fecha | No driver Docker (Windows/WSL), o túnel só existe com o terminal aberto | Deixe o terminal aberto durante toda a demo |
| Interface sempre mostra o mesmo Pod | Acesso via `kubectl port-forward`, que conecta a **um único Pod** | Use `minikube service` (passa pelo Service) |
| Aviso "previously managed with kubectl apply" no rollback | Comportamento normal do `kubectl rollout undo` | Pode ignorar na demo. Em produção, o rollback é feito revertendo o YAML no Git |
| Pod recusado com erro de "PodSecurity" | O namespace exige o padrão `restricted` | Use o `03-deployment.yaml` fornecido (já está em conformidade) |
| HPA mostra `<unknown>` | metrics-server ainda coletando | Aguarde cerca de 1 minuto após `minikube addons enable metrics-server` |

## 5. Limpeza

```bash
kubectl delete namespace techflow   # remove todos os objetos do projeto
minikube stop                        # desliga o cluster (minikube delete apaga tudo)
```
