# Glossário de termos técnicos

Os termos aparecem em ordem alfabética. Entre parênteses está o slide em que cada um é usado.

| Termo | Explicação simples | Na TechFlow / no laboratório |
|---|---|---|
| **API Server** (kube-apiserver) | Porta de entrada do cluster. Recebe, valida e grava todos os pedidos | Recebe o `kubectl apply` (9, 10) |
| **Auto-healing** | Recuperação automática: o sistema substitui o que falhou sem intervenção humana | Pod excluído é recriado (15, 22) |
| **base64** | Forma de **codificar** texto. É reversível e **não** é criptografia | Valores do Secret (14, 21) |
| **Blue-Green / Canary** | Estratégias de deploy: trocar todo o tráfego de uma vez (blue-green) ou liberar aos poucos (canary) | Citadas como evolução; não fazem parte da demo |
| **CI/CD** | Integração contínua (testar e construir a cada mudança) e entrega contínua (publicar automaticamente) | Fluxo proposto (26) |
| **Cluster** | Conjunto de máquinas (nós) gerenciadas como uma só | Minikube: cluster de 1 nó |
| **CNCF** | Cloud Native Computing Foundation, fundação que mantém o Kubernetes | Fonte da pesquisa de 2026 (6) |
| **ConfigMap** | Objeto com configuração não sensível, separada da imagem | `portal-config` (14, 21) |
| **Contêiner** | Processo isolado pelo kernel, criado a partir de uma imagem | `portal` (7) |
| **containerd** | Runtime que executa os contêineres nos nós (via CRI) | Runtime do Minikube (8, 11) |
| **Control Plane** | Conjunto de componentes que decidem: API Server, etcd, Scheduler, Controller Manager | (9, 10) |
| **Controller / Controller Manager** | Laço que compara o estado desejado com o atual e corrige a diferença | ReplicaSet controller (10) |
| **CRI** | Container Runtime Interface: padrão de comunicação entre o kubelet e o runtime | (8) |
| **Declarativo** | Descrever o resultado desejado, e não os passos para chegar a ele | YAML do projeto (6) |
| **Deployment** | Objeto que gerencia uma aplicação sem estado: réplicas, versão, atualização e rollback | `techflow-portal` (12) |
| **Downward API** | Mecanismo que informa ao contêiner dados do próprio Pod (nome, IP, nó) | Mostrado no portal (11) |
| **Endpoint / EndpointSlice** | Lista dos IPs dos Pods prontos atrás de um Service | `kubectl get endpointslices` (20) |
| **etcd** | Banco chave-valor distribuído que guarda o estado do cluster | (9, 10) |
| **Gateway API** | Sucessora recomendada do Ingress para tráfego HTTP de entrada | (13, 27) |
| **HPA** | Horizontal Pod Autoscaler: ajusta réplicas automaticamente por métricas | `opcional/hpa.yaml` (15) |
| **Imagem (OCI)** | Pacote imutável com a aplicação e suas dependências, no padrão Open Container Initiative | `techflow-portal:1.0.0` (8) |
| **Ingress** | Regras de roteamento HTTP por domínio ou caminho; precisa de um controlador | `opcional/ingress.yaml` (13) |
| **kubectl** | Ferramenta de linha de comando para conversar com o API Server | Todos os comandos da demo |
| **kubelet** | Agente de cada nó: cria contêineres, executa probes e reporta o status | Reinicia o contêiner na demo 4 (11) |
| **kube-proxy** | Configura a rede dos nós para que o Service funcione | (11) |
| **Label / selector** | Etiqueta chave-valor e o filtro que a seleciona; é assim que objetos se ligam | `app: techflow-portal` |
| **Liveness probe** | Teste "estou vivo?". Se falhar, o contêiner é reiniciado | `/healthz` (11) |
| **Manifest** | Arquivo YAML que descreve um objeto Kubernetes | Pasta `k8s/` |
| **Minikube** | Ferramenta que cria um cluster Kubernetes local | Ambiente da demo (17) |
| **MTTR** | *Mean Time To Recovery*, tempo médio para restaurar o serviço | Meta de resultado (25) |
| **Namespace** | Divisão lógica do cluster | `techflow` |
| **NodePort** | Tipo de Service que abre uma porta fixa em cada nó | 30080 (13) |
| **Orquestração** | Automação do ciclo de vida de contêineres em um cluster | (7) |
| **Pod** | Menor unidade do Kubernetes: um ou mais contêineres com IP compartilhado | (11) |
| **Pod Security Admission** | Verificação que recusa Pods inseguros conforme o padrão do namespace | `restricted` (24) |
| **RBAC** | *Role-Based Access Control*: quem pode fazer o quê no cluster | Proposto para produção (24) |
| **Readiness probe** | Teste "posso receber tráfego?". Se falhar, o Pod sai do Service | `/readyz`, que a v3-bug reprova (23) |
| **Reconciliação** | Processo contínuo de levar o estado atual ao desejado | Princípio central (6) |
| **ReplicaSet** | Garante N Pods idênticos; um por versão do Deployment | `techflow-portal-5b4c6d956` (12) |
| **Rollback** | Voltar para uma versão anterior | `kubectl rollout undo` (23) |
| **Rolling update** | Atualização gradual, Pod a Pod, sem indisponibilidade | v1 → v2 (23) |
| **Scheduler** | Escolhe em qual nó cada Pod vai rodar | (9, 10) |
| **Secret** | Objeto para dados sensíveis (senhas, tokens) | `portal-secret` (14, 21) |
| **Service** | Endereço estável que balanceia o tráfego entre Pods | `techflow-portal` (13, 20) |
| **SIGTERM** | Sinal enviado ao processo para que ele encerre com segurança | Tratado em `server.js` |
| **Worker Node** | Máquina que executa os Pods | Nó `minikube` (11) |
| **YAML** | Formato de texto usado para escrever os manifests | Pasta `k8s/` |
