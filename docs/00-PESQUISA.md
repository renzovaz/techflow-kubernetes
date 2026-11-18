# Kubernetes: Fundamentos de Orquestração de Contêineres

**Estudo de caso, etapa 1: pesquisa e fundamentação**
Disciplina: Integração · Curso: Engenharia de Software
Data de referência das informações: novembro de 2026

> **Convenções do documento**
> - 📘 **Conceito**: definição técnica baseada na documentação oficial ou na literatura.
> - 🧪 **Exemplo ilustrativo**: trecho de código ou cenário criado para fins didáticos.
> - 🏢 **Situação real**: fato documentado com fonte citada.
> - ⚠️ **Simulação acadêmica**: a empresa do Capítulo 6 é **fictícia**, assim como seus números.

---

## Sumário

1. Introdução
2. Objetivos
3. Fundamentação teórica
4. Arquitetura e funcionamento do Kubernetes
5. Principais recursos e funcionalidades
6. Estudo de caso (simulação acadêmica)
7. Proposta de implementação prática (laboratório)
8. Segurança e boas práticas
9. Relação com a disciplina de Integração
10. Considerações finais
11. Referências bibliográficas

---

## 1. Introdução

A forma de construir e entregar software mudou bastante na última década. Aplicações que antes eram um único bloco instalado num servidor físico passaram a ser divididas em serviços menores. Esses serviços são empacotados em **contêineres** e executados em infraestrutura de nuvem, muitas vezes com várias implantações por dia. Com isso surgiu um problema operacional: **como executar, conectar, escalar e manter funcionando centenas ou milhares de contêineres espalhados por várias máquinas** sem depender de intervenção manual constante?

O **Kubernetes** (abreviado como **K8s**) tornou-se a resposta predominante a essa pergunta. 🏢 Segundo a pesquisa anual da CNCF publicada em janeiro de 2026, **82% das organizações que usam contêineres executam Kubernetes em produção**, contra 66% em 2023 (CNCF, 2026). A amostra foi de 628 profissionais, entrevistados em setembro de 2025. O percentual vale para quem já usa contêineres, e não para todas as empresas.

Este documento é a primeira etapa de um trabalho acadêmico. Ele reúne a fundamentação teórica, descreve a arquitetura e os recursos do Kubernetes, apresenta um estudo de caso simulado, propõe um laboratório prático e relaciona o tema com a disciplina de Integração. A base principal é a documentação oficial (kubernetes.io), complementada por publicações da CNCF e por artigos acadêmicos de referência.

---

## 2. Objetivos

### 2.1 Objetivo geral

Compreender os fundamentos da orquestração de contêineres com Kubernetes (conceitos, arquitetura, recursos, segurança e aplicação) e construir a base teórica para uma implementação prática e uma apresentação.

### 2.2 Objetivos específicos

- Explicar que problema o Kubernetes resolve e como a tecnologia evoluiu.
- Diferenciar contêineres, Docker e orquestração.
- Descrever os componentes do *control plane* e dos *worker nodes* e como eles interagem.
- Apresentar os principais objetos da API (Deployment, Service, Ingress, ConfigMap, Secret etc.) com exemplos.
- Analisar escalabilidade, *auto-healing*, atualizações e estratégias de implantação.
- Modelar um estudo de caso empresarial (simulado) de adoção do Kubernetes.
- Propor um laboratório reproduzível com Docker, Minikube e kubectl.
- Levantar práticas de segurança e relacionar o tema com integração, CI/CD e DevOps.

---

## 3. Fundamentação teórica

### 3.1 Contêineres: o ponto de partida

📘 Um **contêiner** é um processo, ou grupo de processos, isolado do restante do sistema operacional por recursos do kernel Linux. Os **namespaces** isolam a visão de processos, rede, sistema de arquivos e usuários. Os **cgroups** limitam o consumo de CPU e memória. O contêiner é criado a partir de uma **imagem**: um pacote imutável e em camadas com a aplicação e suas dependências, padronizado pela **Open Container Initiative (OCI)**.

Diferentemente de uma máquina virtual, o contêiner **compartilha o kernel do host**. Por isso ele inicia em segundos e consome menos recursos. O resultado prático é a portabilidade: a mesma imagem roda no notebook do desenvolvedor, no servidor de testes e em produção.

```
 Máquinas Virtuais                       Contêineres
┌──────┐┌──────┐┌──────┐          ┌──────┐┌──────┐┌──────┐
│ App A││ App B││ App C│          │ App A││ App B││ App C│
│ Libs ││ Libs ││ Libs │          │ Libs ││ Libs ││ Libs │
│SO vm ││SO vm ││SO vm │          └──────┘└──────┘└──────┘
└──────┘└──────┘└──────┘          ┌──────────────────────┐
┌──────────────────────┐          │ Runtime (containerd) │
│      Hipervisor      │          ├──────────────────────┤
├──────────────────────┤          │  SO do host (kernel) │
│     Infraestrutura   │          ├──────────────────────┤
└──────────────────────┘          │     Infraestrutura   │
                                  └──────────────────────┘
```

### 3.2 O que é orquestração de contêineres

📘 **Orquestração** é a automação do ciclo de vida de contêineres em um **conjunto de máquinas** (cluster). Ela cobre:

- **Agendamento** (*scheduling*): decidir em qual máquina cada contêiner vai rodar.
- **Escalonamento**: aumentar ou reduzir o número de instâncias conforme a demanda.
- **Descoberta de serviços e balanceamento de carga**: permitir que serviços se encontrem e dividir o tráfego entre instâncias.
- **Recuperação automática**: substituir instâncias que falham.
- **Atualizações controladas**: trocar versões sem indisponibilidade e reverter se necessário.
- **Gestão de configuração, segredos e armazenamento.**

Com um único servidor e três contêineres, um `docker run` resolve. Com 40 serviços, 300 réplicas e 20 servidores, essas tarefas manuais se tornam inviáveis e propensas a erro. É esse o problema que um orquestrador resolve.

### 3.3 O que é Kubernetes e qual problema ele resolve

📘 A documentação oficial define o Kubernetes como *"uma plataforma portável, extensível e de código aberto para gerenciar cargas de trabalho e serviços conteinerizados, que facilita tanto a configuração declarativa quanto a automação"* (KUBERNETES, 2026a). O nome vem do grego e significa "timoneiro" ou "piloto".

Duas ideias sustentam todo o sistema:

1. **Modelo declarativo.** O usuário descreve o **estado desejado** em arquivos YAML, por exemplo "quero 3 réplicas da imagem `loja:1.2`", em vez de listar comandos.
2. **Laços de controle (*reconciliation loops*).** Controladores comparam continuamente o **estado atual** com o **estado desejado** e agem para eliminar a diferença.

```
        ┌────────────────────┐
        │  Estado desejado   │  (YAML aplicado via API)
        └─────────┬──────────┘
                  │ compara
        ┌─────────▼──────────┐      diferença?     ┌──────────────┐
        │    Controlador     ├────────────────────►│     Age      │
        └─────────▲──────────┘                     │ (cria/remove │
                  │ observa                        │    Pods)     │
        ┌─────────┴──────────┐                     └──────┬───────┘
        │   Estado atual     │◄───────────────────────────┘
        └────────────────────┘
```

O problema resolvido, portanto, é manter aplicações conteinerizadas **funcionando no estado pretendido, de forma automática e em escala**, abstraindo as máquinas individuais.

### 3.4 História e evolução

| Período | Marco | Tipo |
|---|---|---|
| ~2003–2004 | O Google cria o **Borg**, sistema interno de gerenciamento de clusters. Depois vem o **Omega**, que explora um *scheduler* com estado compartilhado. | 🏢 (Verma et al., 2015; Burns et al., 2016) |
| 2013 | O Docker populariza contêineres com imagens e uma CLI simples. | 🏢 |
| 06/06/2014 | Primeiro *commit* público do Kubernetes no GitHub. O projeto é anunciado pelo Google e liderado inicialmente por Joe Beda, Brendan Burns e Craig McLuckie. | 🏢 (Kubernetes, 2024) |
| 07/2015 | Lançamento da **v1.0** na OSCON. O projeto é doado à recém-criada **Cloud Native Computing Foundation (CNCF)**, ligada à Linux Foundation. | 🏢 (Burns, 2018) |
| 2016–2017 | Disputa entre orquestradores (Docker Swarm, Apache Mesos/Marathon). Até o fim de 2017, os grandes provedores lançam serviços gerenciados (GKE, AKS, EKS). | 🏢 |
| 03/2018 | O Kubernetes se torna o **primeiro projeto "graduado"** da CNCF. | 🏢 (CNCF, 2018) |
| 2016–2020 | Surgem as interfaces plugáveis **CRI** (runtime), **CNI** (rede) e **CSI** (armazenamento), além dos CRDs, que permitem estender a API. | 🏢 |
| 05/2022 | A **v1.24** remove o *dockershim*. O Kubernetes passa a usar runtimes CRI, como containerd e CRI-O. Imagens Docker continuam compatíveis, porque seguem o padrão OCI. | 🏢 (Kubernetes, 2022) |
| 2023–2025 | Gateway API chega a GA (v1.0, out./2023). DRA (*Dynamic Resource Allocation*) fica estável na v1.34, com foco em GPUs e IA. | 🏢 |
| 11/2025–03/2026 | Anunciada a **aposentadoria do controlador Ingress NGINX**, com manutenção até março de 2026. A comunidade recomenda migrar para a **Gateway API**. | 🏢 (Kubernetes, 2025) |
| 26/08/2026 | Lançamento da **v1.37 ("Garhwal")**, versão mais recente na data deste documento. | 🏢 (Kubernetes, 2026b) |

Desde a v1.22, o projeto lança **três versões *minor* por ano**. Cada uma recebe cerca de 14 meses de correções: 12 meses de suporte e 2 de manutenção.

### 3.5 Docker × Kubernetes

Comparar Docker com Kubernetes como se fossem concorrentes é um erro comum. Eles atuam em **camadas diferentes** e se complementam.

| Aspecto | Docker | Kubernetes |
|---|---|---|
| Função principal | Construir imagens e executar contêineres em **um host** | Orquestrar contêineres em **um cluster de vários hosts** |
| Unidade básica | Contêiner | Pod (um ou mais contêineres) |
| Escalabilidade | Manual (`docker run` repetido) ou Compose em um host | Declarativa e automática (réplicas, HPA) |
| Recuperação de falhas | `restart policy` local | Reagendamento em outro nó, *probes*, ReplicaSet |
| Rede | Bridge local, portas publicadas | Rede plana entre Pods, Services com IP virtual e DNS |
| Atualização | Parar e subir de novo | *Rolling update* com rollback |
| Orquestrador "nativo" | Docker Swarm (mais simples, pouco adotado) | O próprio Kubernetes |

No fluxo típico, o **Docker** (ou outra ferramenta como Buildah ou BuildKit) **constrói a imagem**, um **registry** a armazena e o **Kubernetes** a executa por meio de um runtime CRI, como o **containerd**.

### 3.6 Por que as empresas adotam Kubernetes

- **Padronização**: a mesma API funciona em AWS (EKS), Azure (AKS), Google Cloud (GKE), *on-premises* e *edge*, o que reduz a dependência de um único fornecedor.
- **Eficiência de recursos**: o *scheduler* empacota cargas nos nós de forma mais densa do que uma VM por aplicação.
- **Resiliência e disponibilidade** com auto-healing e réplicas distribuídas.
- **Velocidade de entrega**: implantações frequentes e reversíveis.
- **Ecossistema**: Helm, Prometheus, Argo CD, Istio e centenas de outros projetos da CNCF.
- **Cargas de IA/ML**: 🏢 a mesma pesquisa da CNCF indica que 66% das organizações que hospedam modelos de IA generativa usam Kubernetes para parte ou toda a inferência (CNCF, 2026).

### 3.7 Vantagens, desvantagens e limitações

| Vantagens | Desvantagens e limitações |
|---|---|
| Automação de implantação, escala e recuperação | **Curva de aprendizado alta**: muitos conceitos e objetos |
| Portabilidade entre nuvens | **Complexidade operacional** (atualizar o cluster a cada ~4 meses, rede, armazenamento) |
| Configuração declarativa e versionável (*Infrastructure as Code*) | **Exagero para sistemas pequenos**: um monólito com pouco tráfego pode rodar melhor em PaaS ou numa VM |
| Ecossistema e comunidade muito grandes | Aplicações **com estado** (bancos de dados) exigem cuidado extra |
| Extensível (CRDs, operadores) | **Custos ocultos**: equipe especializada, observabilidade, *control plane* gerenciado |
| Atualizações sem downtime e rollback | **Superfície de ataque** ampla se mal configurado (ver Cap. 8) |

🏢 A pesquisa da CNCF de 2025 aponta que, pela primeira vez, **"mudanças culturais na equipe de desenvolvimento" (47%)** superaram a complexidade técnica como principal desafio na adoção de contêineres (CNCF, 2026). O fator humano pesa tanto quanto o técnico.

### 3.8 Relação com DevOps, Cloud Computing e microsserviços

- **Microsserviços**: cada serviço vira uma imagem e um Deployment independentes, com seu próprio ciclo de versão e escala. O Kubernetes oferece descoberta (DNS), balanceamento e isolamento (Namespaces), que são necessidades básicas dessa arquitetura.
- **DevOps**: o YAML versionado no Git torna a infraestrutura parte do código. Pipelines de CI/CD aplicam mudanças automaticamente, e práticas como **GitOps** (Argo CD, Flux) usam o Git como fonte de verdade.
- **Cloud Computing**: o Kubernetes é a base do modelo **cloud native**. Pode ser oferecido como serviço gerenciado (PaaS/CaaS) e integra-se a balanceadores, discos e autoescalonamento de nós do provedor.

```
   Microsserviços ──empacotados em──► Contêineres ──orquestrados por──► Kubernetes
         ▲                                                                   │
         │                       DevOps / CI-CD (automação)                  │
         └───────────────────────────────────────────────────────────────────┘
                                 executa sobre: Cloud / on-premises
```


---

## 4. Arquitetura e funcionamento do Kubernetes

### 4.1 Visão geral do cluster

📘 Um **cluster** Kubernetes é um conjunto de máquinas (físicas ou virtuais) dividido em dois papéis (KUBERNETES, 2026c):

- **Control plane** (plano de controle): o "cérebro". Toma decisões globais, como agendamento, e reage a eventos.
- **Worker nodes** (nós de trabalho): as máquinas que **executam os contêineres** das aplicações.

```
                         ┌──────────────── CONTROL PLANE ─────────────────┐
  kubectl / CI-CD ──────►│  ┌────────────────┐        ┌────────────────┐  │
     (HTTPS/REST)        │  │ kube-apiserver │◄──────►│      etcd      │  │
                         │  └──▲─────▲────▲──┘        │ (chave-valor)  │  │
                         │     │     │    │           └────────────────┘  │
                         │ ┌───┴───┐ │ ┌──┴──────────────────┐ ┌───────┐  │
                         │ │kube-  │ │ │kube-controller-     │ │cloud- │  │
                         │ │schedu-│ │ │manager              │ │contr.-│  │
                         │ │ler    │ │ │(Deployment, Node,   │ │manager│  │
                         │ └───────┘ │ │ ReplicaSet, Job...) │ │(opc.) │  │
                         │           │ └─────────────────────┘ └───────┘  │
                         └───────────┼────────────────────────────────────┘
                     watch / status  │  (somente o API Server acessa o etcd)
         ┌───────────────────────────┼──────────────────────────────┐
┌────────┴─────── WORKER NODE 1 ─────┴──┐        ┌────────── WORKER NODE 2 ──────────┐
│ ┌─────────┐ ┌────────────┐            │        │ ┌─────────┐ ┌────────────┐        │
│ │ kubelet │ │ kube-proxy │            │        │ │ kubelet │ │ kube-proxy │        │
│ └────┬────┘ └────────────┘            │        │ └────┬────┘ └────────────┘        │
│      │ CRI                            │        │      │ CRI                        │
│ ┌────▼──────────────────┐             │        │ ┌────▼──────────────────┐         │
│ │ containerd / CRI-O    │             │        │ │ containerd / CRI-O    │         │
│ └───────────────────────┘             │        │ └───────────────────────┘         │
│ ┌─Pod──────┐ ┌─Pod──────┐             │        │ ┌─Pod──────┐                      │
│ │[app]     │ │[app][log]│             │        │ │[app]     │                      │
│ └──────────┘ └──────────┘             │        │ └──────────┘                      │
└───────────────────────────────────────┘        └───────────────────────────────────┘
          ▲  rede de Pods (plugin CNI: Calico, Cilium, Flannel...)  ▲
```

### 4.2 Componentes do control plane

| Componente | Função | Analogia didática |
|---|---|---|
| **kube-apiserver** | Porta de entrada única do cluster. Expõe a API REST, autentica, autoriza (RBAC), aplica *admission controllers*, valida e persiste os objetos no etcd. Todos os outros componentes conversam **apenas** com ele. Escala horizontalmente. | Recepção e protocolo de uma empresa |
| **etcd** | Banco **chave-valor distribuído e consistente** (algoritmo de consenso **Raft**) que guarda **todo o estado** do cluster. Em alta disponibilidade, roda em número ímpar de membros (3 ou 5) para manter quórum. Precisa de backup. | Livro de registros oficial |
| **kube-scheduler** | Observa Pods **sem nó atribuído** e escolhe o melhor nó em duas fases: **filtragem** (o nó tem CPU/memória suficientes? respeita *taints*, afinidade, seletores?) e **pontuação** (*scoring*: distribuição, balanceamento de uso). Ele grava a decisão (*binding*) via API, mas não inicia o contêiner. | Gerente de alocação de salas |
| **kube-controller-manager** | Executa os **controladores**, cada um um laço de reconciliação: Deployment, ReplicaSet, Node (detecta nós inativos), Job, EndpointSlice, ServiceAccount etc. | Supervisores que conferem se tudo está como combinado |
| **cloud-controller-manager** (opcional) | Integra o cluster ao provedor de nuvem: cria balanceadores para Services `LoadBalancer`, rotas e informações de nós. | Ponte com o "senhorio" do prédio |

### 4.3 Componentes dos worker nodes

| Componente | Função |
|---|---|
| **kubelet** | Agente que roda em **cada nó**. Recebe as especificações (PodSpecs) atribuídas ao seu nó, pede ao runtime que crie os contêineres, executa as *probes* de saúde e reporta o status dos Pods e do nó ao API Server. |
| **Container runtime** | Software que efetivamente executa os contêineres, por meio da **CRI** (*Container Runtime Interface*). Exemplos: **containerd** e **CRI-O**. |
| **kube-proxy** | Implementa a abstração de **Service** no nó, programando regras de rede (iptables, IPVS ou nftables) que direcionam o tráfego do IP virtual do Service para os Pods. Alguns plugins CNI, como o Cilium com eBPF, podem substituí-lo. |
| **Plugin CNI** | Não faz parte do "núcleo", mas é obrigatório: implementa a rede de Pods (cada Pod recebe um IP e todos se comunicam sem NAT) e, em muitos casos, as Network Policies. |

### 4.4 Pods e contêineres

📘 O **Pod** é a **menor unidade implantável** do Kubernetes. Ele agrupa **um ou mais contêineres** que:

- compartilham o **mesmo IP** e espaço de portas (conversam via `localhost`);
- podem compartilhar **volumes**;
- são agendados juntos, sempre no **mesmo nó**.

O caso mais comum é **um contêiner por Pod**. Vários contêineres aparecem em padrões como **sidecar** (um agente de logs ou proxy ao lado da aplicação) e **init containers** (que rodam antes da aplicação para preparar o ambiente).

Pods são **efêmeros e descartáveis**. Quando um Pod morre, ele não é "consertado": é **substituído** por outro, com outro IP. Por isso quase nunca se cria Pod diretamente; usa-se um controlador (Deployment) e um endereço estável (Service).

🧪 Exemplo mínimo de Pod:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: web
  labels:
    app: web
spec:
  containers:
    - name: web
      image: nginx:1.27
      ports:
        - containerPort: 80
```

### 4.5 Como os componentes trabalham juntos: o ciclo de um Deployment

O fluxo abaixo mostra o que acontece após `kubectl apply -f deployment.yaml` (3 réplicas):

```
 1. kubectl ──POST Deployment──► API Server ──grava──► etcd
 2. Deployment controller (watch) vê o novo Deployment ──cria──► ReplicaSet
 3. ReplicaSet controller vê 0 de 3 Pods ──cria──► 3 objetos Pod (sem nó)
 4. Scheduler (watch) vê Pods pendentes ──filtra/pontua──► grava binding (Pod→Nó)
 5. kubelet do nó escolhido (watch) vê Pod atribuído ──CRI──► runtime baixa imagem e inicia contêiner
 6. kubelet reporta status "Running" / probes ──► API Server ──► etcd
 7. EndpointSlice controller adiciona IPs dos Pods prontos ao Service; kube-proxy atualiza regras
```

Três características aparecem nesse fluxo:

- **Comunicação centralizada**: nenhum componente fala diretamente com outro. Todos leem e escrevem no API Server.
- **Mecanismo *watch***: os componentes recebem notificações de mudanças em vez de consultar o estado repetidamente (*polling*).
- **Desacoplamento**: cada controlador tem uma responsabilidade única. Se um falhar e voltar, ele simplesmente retoma a reconciliação a partir do estado salvo no etcd.


---

## 5. Principais recursos e funcionalidades

### 5.1 Recursos fundamentais (objetos da API)

Todo objeto Kubernetes tem quatro partes: `apiVersion`, `kind`, `metadata` e `spec` (estado desejado). O `status` (estado atual) é preenchido pelo sistema. Os objetos se relacionam principalmente por **labels** e **selectors**.

```
                     ┌──────────┐  roteia por host/path   ┌───────────┐
 Usuário ──HTTP────► │ Ingress  │ ──────────────────────► │  Service  │ selector: app=web
                     └──────────┘                         └─────┬─────┘
                                                                │ balanceia
 ┌───────────── Namespace "loja" ─────────────────────────────▼──────────────┐
 │ Deployment ──gerencia──► ReplicaSet ──mantém N──► Pod  Pod  Pod (app=web)  │
 │                                                    │                       │
 │      ConfigMap ──env/arquivo──────────────────────►│                       │
 │      Secret    ──env/arquivo──────────────────────►│                       │
 │      PVC ──vinculado a──► PV (disco) ──montado───►│                       │
 └────────────────────────────────────────────────────────────────────────────┘
```

#### Namespaces

📘 Dividem **logicamente** um cluster em espaços isolados de nomes, permissões (RBAC) e cotas (`ResourceQuota`).
**Quando usar:** separar equipes, projetos ou ambientes (`dev`, `homolog`). Para isolar produção com rigor, muitas empresas preferem **clusters separados**, já que Namespace não é uma fronteira de segurança forte.

```bash
kubectl create namespace loja
kubectl get pods -n loja
```

#### ReplicaSet

📘 Garante que exista **sempre um número N de Pods** idênticos, selecionados por label. Se um Pod some, cria outro; se sobra, remove.
**Quando usar:** quase nunca diretamente. O Deployment cria e gerencia ReplicaSets, um para cada versão da aplicação.

#### Deployment

📘 Gerencia aplicações **sem estado** (*stateless*) de forma declarativa. Controla ReplicaSets e oferece **rolling update**, histórico de revisões e **rollback**.
**Quando usar:** APIs, front-ends e *workers* sem estado local. Para bancos de dados ou serviços que precisam de identidade estável, usa-se **StatefulSet**. Para um agente por nó, **DaemonSet**. Para tarefas que terminam, **Job/CronJob**.

🧪 Exemplo:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: loja
spec:
  replicas: 3
  selector:
    matchLabels: { app: web }
  strategy:
    type: RollingUpdate
    rollingUpdate: { maxSurge: 1, maxUnavailable: 0 }
  template:
    metadata:
      labels: { app: web }
    spec:
      containers:
        - name: web
          image: registry.exemplo.com/loja-web:1.0.0
          ports: [{ containerPort: 8080 }]
          resources:
            requests: { cpu: "100m", memory: "128Mi" }
            limits:   { memory: "256Mi" }
          readinessProbe:
            httpGet: { path: /health/ready, port: 8080 }
          livenessProbe:
            httpGet: { path: /health/live, port: 8080 }
```

#### Service

📘 Fornece um **endereço estável** (IP virtual e nome DNS, como `web.loja.svc.cluster.local`) para um conjunto dinâmico de Pods e **balanceia** o tráfego entre eles.

| Tipo | Acesso | Uso típico |
|---|---|---|
| `ClusterIP` (padrão) | Somente dentro do cluster | Comunicação entre microsserviços |
| `NodePort` | Porta fixa (30000–32767) em cada nó | Laboratórios, testes |
| `LoadBalancer` | Balanceador externo do provedor de nuvem | Expor um serviço à internet em nuvem |
| `ExternalName` | Alias DNS para serviço externo | Integrar um banco gerenciado fora do cluster |

```yaml
apiVersion: v1
kind: Service
metadata: { name: web, namespace: loja }
spec:
  selector: { app: web }
  ports: [{ port: 80, targetPort: 8080 }]
```

#### Ingress (e a Gateway API)

📘 O **Ingress** define regras de roteamento **HTTP/HTTPS** de fora para dentro do cluster: por domínio (`loja.exemplo.com`), por caminho (`/api` → serviço `api`) e com terminação TLS. Ele **só funciona se houver um Ingress Controller instalado**, que é o software que de fato implementa as regras.

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata: { name: loja, namespace: loja }
spec:
  ingressClassName: nginx
  rules:
    - host: loja.local
      http:
        paths:
          - path: /
            pathType: Prefix
            backend: { service: { name: web, port: { number: 80 } } }
```

> ⚠️ **Atualização importante (2025–2026).** 🏢 Em novembro de 2025, o SIG Network e o Security Response Committee do Kubernetes anunciaram a **aposentadoria do controlador comunitário Ingress NGINX**. A manutenção de melhor esforço terminou em **março de 2026**, e desde então o projeto **não recebe correções, nem de segurança** (KUBERNETES, 2025). A **API Ingress continua existindo** (estável, porém congelada em funcionalidades). A recomendação do projeto para novas implantações é a **Gateway API** (objetos `GatewayClass`, `Gateway`, `HTTPRoute`), implementada por controladores como Envoy Gateway, Istio, Cilium, kgateway e NGINX Gateway Fabric. Para migração, o projeto lançou o **ingress2gateway 1.0** (março de 2026).
> **Implicação para o trabalho:** o Ingress continua válido para fins didáticos, mas é recomendável **citar a Gateway API como evolução** e, se possível, demonstrá-la no laboratório (Cap. 7).

🧪 Equivalente com Gateway API:

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata: { name: loja, namespace: loja }
spec:
  parentRefs: [{ name: gateway-principal }]
  hostnames: ["loja.local"]
  rules:
    - backendRefs: [{ name: web, port: 80 }]
```

#### ConfigMap

📘 Armazena **configuração não sensível** (chave-valor ou arquivos) separada da imagem, seguindo o princípio de configuração externa do *Twelve-Factor App*. A mesma imagem pode rodar em dev e em produção com ConfigMaps diferentes.
**Quando usar:** URLs de serviços, *feature flags*, nível de log, arquivos de configuração.

```yaml
apiVersion: v1
kind: ConfigMap
metadata: { name: web-config, namespace: loja }
data:
  APP_COR_TEMA: "azul"
  LOG_LEVEL: "info"
```

#### Secret

📘 Semelhante ao ConfigMap, mas destinado a **dados sensíveis** (senhas, tokens, certificados TLS).
**Atenção:** por padrão, os valores são apenas codificados em **base64, o que não é criptografia**. A proteção real depende de RBAC, de **criptografia em repouso no etcd** e, idealmente, de um cofre externo (Cap. 8).

```yaml
apiVersion: v1
kind: Secret
metadata: { name: web-secret, namespace: loja }
type: Opaque
stringData:            # o API Server converte para base64
  DB_PASSWORD: "troque-me"
```

Uso no Pod (trecho do Deployment):

```yaml
envFrom:
  - configMapRef: { name: web-config }
  - secretRef:    { name: web-secret }
```

#### Persistent Volumes (PV) e Persistent Volume Claims (PVC)

📘 Como o sistema de arquivos de um contêiner é efêmero, dados que precisam sobreviver ao Pod usam volumes persistentes:

- **PersistentVolume (PV)**: um pedaço de armazenamento real do cluster (disco de nuvem, NFS, volume local), provisionado pelo administrador ou dinamicamente por uma **StorageClass** via driver **CSI**.
- **PersistentVolumeClaim (PVC)**: o **pedido** de armazenamento feito pela aplicação ("quero 5 GiB, leitura e escrita por um nó"). O Kubernetes vincula o PVC a um PV compatível.

Essa separação desacopla **quem usa** o armazenamento (desenvolvedor) de **como ele é fornecido** (infraestrutura).
**Quando usar:** bancos de dados, uploads, filas persistentes, geralmente com **StatefulSet**.

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata: { name: dados-postgres, namespace: loja }
spec:
  accessModes: ["ReadWriteOnce"]
  resources: { requests: { storage: 5Gi } }
  storageClassName: standard
```

#### Resumo: quando usar cada recurso

| Necessidade | Recurso |
|---|---|
| Rodar N cópias de uma API sem estado e atualizá-la | Deployment (que cria ReplicaSets) |
| Endereço estável e balanceamento interno | Service `ClusterIP` |
| Expor HTTP(S) por domínio/caminho | Gateway API (recomendado) ou Ingress |
| Parâmetros de configuração | ConfigMap |
| Credenciais e certificados | Secret (com criptografia e RBAC) |
| Dados que sobrevivem ao Pod | PVC + PV (StorageClass) |
| Separar equipes e ambientes | Namespace + RBAC + ResourceQuota |


### 5.2 Funcionamento e principais funcionalidades

#### Orquestração e gerenciamento de contêineres

O usuário declara *o quê* e os controladores executam *como*. O sistema gerencia criação, posicionamento, reinício, atualização e remoção de contêineres em todo o cluster, como descrito no fluxo da seção 4.5.

#### Escalabilidade horizontal

📘 Escalar horizontalmente é **aumentar o número de réplicas** em vez de usar uma máquina maior (escala vertical). Há três níveis:

| Nível | Mecanismo | O que ajusta |
|---|---|---|
| Manual | `kubectl scale deployment web --replicas=5` | Réplicas |
| **HPA** (*Horizontal Pod Autoscaler*) | Ajusta réplicas automaticamente por métricas (CPU, memória ou métricas customizadas); requer o **metrics-server** | Réplicas |
| **VPA** (*Vertical Pod Autoscaler*, complemento) | Recomenda ou ajusta *requests/limits* | Recursos por Pod |
| **Cluster Autoscaler / Karpenter** | Adiciona ou remove **nós** quando há Pods pendentes ou nós ociosos | Máquinas |

O HPA calcula, de forma simplificada: `réplicas_desejadas = ⌈réplicas_atuais × (uso_atual / uso_alvo)⌉`.
Exemplo: com 3 réplicas a 90% de CPU e alvo de 60%, ele calcula ⌈3 × 1,5⌉ = 5 réplicas (KUBERNETES, 2026d).

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: { name: web, namespace: loja }
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: web }
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource: { name: cpu, target: { type: Utilization, averageUtilization: 60 } }
```

#### Balanceamento de carga

- **Interno (L4)**: o Service distribui conexões entre os Pods *prontos* via kube-proxy ou eBPF.
- **Externo (L7)**: Ingress ou Gateway API roteiam por host e caminho e terminam TLS. Um Service `LoadBalancer` aciona o balanceador da nuvem.
- Somente Pods que passam na **readinessProbe** recebem tráfego. É isso que permite atualizações sem erro para o usuário.

#### Auto-healing (recuperação automática)

| Falha | Quem detecta | Reação |
|---|---|---|
| Processo do contêiner termina | kubelet | Reinicia o contêiner (`restartPolicy`), com *backoff* exponencial (`CrashLoopBackOff` se persistir) |
| Aplicação travada, mas processo vivo | **livenessProbe** (kubelet) | Mata e reinicia o contêiner |
| Aplicação ainda não pronta ou sobrecarregada | **readinessProbe** | Retira o Pod do Service temporariamente |
| Inicialização lenta | **startupProbe** | Adia as demais *probes* |
| Pod excluído | ReplicaSet controller | Cria um Pod substituto |
| Nó inteiro falha | Node controller | Marca o nó como `NotReady` e, após a tolerância (padrão de ~5 min), os Pods são despejados e recriados em outros nós |

#### Distribuição de aplicações entre nós

O scheduler decide o posicionamento com base em:

- **requests** de CPU e memória (capacidade disponível);
- **nodeSelector / nodeAffinity**: "rodar só em nós com GPU";
- **podAntiAffinity**: "não colocar duas réplicas no mesmo nó";
- **topologySpreadConstraints**: espalhar réplicas entre zonas de disponibilidade;
- **taints e tolerations**: nós "reservados" que só aceitam Pods autorizados.

#### Gerenciamento de recursos (CPU e memória)

- **requests**: quantidade **reservada**, usada pelo scheduler para decidir onde o Pod cabe.
- **limits**: **teto**. Acima do limite de CPU o contêiner é **estrangulado** (*throttling*). Acima do limite de memória ele é **morto** (`OOMKilled`).
- Unidades: CPU em *millicores* (`500m` = meio núcleo), memória em `Mi` ou `Gi`.
- **Classes de QoS**: `Guaranteed` (requests = limits), `Burstable` e `BestEffort` (sem requests). Elas definem a ordem de despejo quando falta memória no nó.
- Por namespace: **ResourceQuota** (total da equipe) e **LimitRange** (padrões por contêiner).

#### Atualizações e rollbacks

```bash
kubectl set image deployment/web web=registry.exemplo.com/loja-web:1.1.0 -n loja
kubectl rollout status  deployment/web -n loja
kubectl rollout history deployment/web -n loja
kubectl rollout undo    deployment/web -n loja            # volta à revisão anterior
kubectl rollout undo    deployment/web --to-revision=2 -n loja
```

Cada alteração no *template* do Pod gera um **novo ReplicaSet**. Os antigos ficam guardados (`revisionHistoryLimit`, padrão 10), e é isso que torna o rollback imediato.

#### Alta disponibilidade (HA)

- **Da aplicação**: várias réplicas, anti-afinidade ou distribuição por zonas, *probes*, e **PodDisruptionBudget** (garante, por exemplo, "no mínimo 2 réplicas ativas" durante manutenções de nós).
- **Do cluster**: *control plane* com **3 ou mais nós** (API Servers atrás de um balanceador, etcd com quórum Raft, scheduler e controller-manager com *leader election*) e nós distribuídos em **várias zonas**. Serviços gerenciados (EKS, AKS, GKE) assumem a HA do *control plane*.

#### Monitoramento e observabilidade

Observabilidade se apoia em três pilares:

| Pilar | Ferramentas comuns (projetos CNCF ou amplamente usados) |
|---|---|
| **Métricas** | metrics-server (uso básico para HPA e `kubectl top`), **Prometheus** + **Grafana**, kube-state-metrics |
| **Logs** | `kubectl logs`; agregação com Fluent Bit/Fluentd + Loki ou Elasticsearch |
| **Traces** | **OpenTelemetry** + Jaeger ou Tempo |

Os comandos básicos para diagnóstico são `kubectl get events`, `kubectl describe pod` e `kubectl top pods`.

### 5.3 Estratégias de implantação

| Estratégia | Como funciona | Vantagens | Desvantagens | Suporte |
|---|---|---|---|---|
| **Recreate** | Derruba todas as réplicas antigas e sobe as novas | Simples, nunca há duas versões juntas | **Indisponibilidade** durante a troca | Nativo (`strategy: Recreate`) |
| **Rolling Update** | Substitui os Pods **gradualmente**, controlado por `maxSurge` (Pods extras permitidos) e `maxUnavailable` (padrão 25% cada) | Sem downtime, sem infraestrutura extra, **padrão** do Deployment | Duas versões convivem por um tempo (exige compatibilidade); rollback não é instantâneo | **Nativo** |
| **Blue-Green** | Duas versões completas: *blue* (atual) e *green* (nova). Após validar a *green*, o tráfego é trocado de uma vez (ex.: mudando o `selector` do Service) | Troca e **rollback instantâneos**, teste em ambiente idêntico | **Dobra os recursos** temporariamente; migrações de banco precisam de cuidado | Manual com labels/Services ou com **Argo Rollouts** / Flagger |
| **Canary** | A nova versão recebe uma **fração pequena do tráfego** (ex.: 5%, 20%, 50%, 100%), aumentada conforme métricas de erro e latência | **Menor risco**: só uma parcela de usuários é afetada; validação com tráfego real | Mais complexo; exige observabilidade e roteamento por peso | Gateway API (`weight` em `HTTPRoute`), *service mesh*, Argo Rollouts, Flagger |

```
Rolling:   v1 v1 v1 v1  →  v2 v1 v1 v1  →  v2 v2 v1 v1  →  v2 v2 v2 v2
Blue-Green: [Service]→ BLUE(v1) ×4      ──troca──►  [Service]→ GREEN(v2) ×4
Canary:    95% → v1   5% → v2  →  50/50  →  100% → v2   (avança se métricas OK)
```

🧪 Canary com pesos na Gateway API:

```yaml
rules:
  - backendRefs:
      - { name: web-v1, port: 80, weight: 90 }
      - { name: web-v2, port: 80, weight: 10 }
```

**Quando usar:** *Rolling* para a maioria dos serviços sem estado. *Blue-Green* quando o rollback precisa ser instantâneo e há recursos sobrando. *Canary* para sistemas críticos com muito tráfego e boa observabilidade.


---

## 6. Estudo de caso: "ViaFácil Store"

> ⚠️ **SIMULAÇÃO ACADÊMICA.** A empresa "ViaFácil Store", seus números e seus resultados são **fictícios**, construídos para fins didáticos. Eles representam cenários típicos descritos na literatura e na documentação, mas **não** são dados de uma empresa real. Casos reais documentados podem ser consultados em <https://kubernetes.io/case-studies/> e <https://www.cncf.io/case-studies/>.

### 6.1 Contextualização

A ViaFácil Store é um *e-commerce* brasileiro de médio porte, com cerca de 60 colaboradores, que vende artigos esportivos. A equipe técnica tem 10 desenvolvedores e **2 analistas de infraestrutura**. O tráfego é sazonal: em campanhas como a Black Friday, o volume de acessos chega a ser **várias vezes maior** que a média, e é nessas datas que a empresa concentra boa parte do faturamento anual.

### 6.2 Arquitetura inicial

```
                ┌───────────────┐
Usuários ─────► │ Nginx (VM 1)  │  proxy reverso manual
                └──────┬────────┘
            ┌──────────┴──────────┐
     ┌──────▼──────┐       ┌──────▼──────┐
     │ VM 2        │       │ VM 3        │   Monólito Node.js (loja + checkout +
     │ app (PM2)   │       │ app (PM2)   │   catálogo + admin), deploy via SSH+script
     └──────┬──────┘       └──────┬──────┘
            └──────────┬──────────┘
               ┌───────▼────────┐
               │ VM 4: PostgreSQL│  (único, sem réplica)
               └────────────────┘
   Configurações em arquivos .env copiados manualmente em cada VM
```

### 6.3 Problemas enfrentados

| # | Problema | Causa raiz |
|---|---|---|
| P1 | **Quedas em picos de acesso** | Capacidade fixa (2 VMs); escalar exige criar VM manualmente, o que leva horas |
| P2 | **Deploys arriscados e noturnos** | Script SSH sequencial; uma falha deixa versões diferentes nas VMs; não há rollback simples |
| P3 | **"Funciona na minha máquina"** | Ambientes de dev, homologação e produção configurados de forma diferente |
| P4 | **Recuperação manual de falhas** | Quando o processo trava, alguém precisa ser acionado de madrugada |
| P5 | **Configuração e senhas dispersas** | `.env` copiados à mão, senhas em texto puro nas VMs |
| P6 | **Baixa utilização de recursos** | VMs dimensionadas para o pico ficam ociosas a maior parte do ano |
| P7 | **Acoplamento** | Um bug no módulo admin derruba o checkout, porque tudo está no mesmo processo |
| P8 | **Pouca visibilidade** | Logs espalhados nas VMs, sem métricas centralizadas |

### 6.4 Proposta de adoção do Kubernetes

A proposta é adotar o Kubernetes **gradualmente**, em fases, para reduzir o risco:

| Fase | Duração estimada* | Entregas |
|---|---|---|
| 0. Capacitação | 1–2 meses | Treinamento da equipe (Docker, K8s, kubectl), laboratório com Minikube |
| 1. Conteinerização | 1–2 meses | Dockerfile do monólito, imagem em registry privado, pipeline de CI que gera imagens |
| 2. Cluster gerenciado | 1 mês | Cluster gerenciado (EKS, AKS ou GKE) com 3 nós em 2+ zonas; namespaces `homolog` e `prod` |
| 3. Migração do monólito | 1–2 meses | Deployment + Service + Gateway API; ConfigMaps/Secrets; HPA; observabilidade |
| 4. Extração de serviços | contínua | Separar **checkout** e **catálogo** como microsserviços independentes (padrão *strangler fig*) |
| 5. GitOps e CD | contínua | Argo CD sincronizando manifests do Git; canary para o checkout |

\* Durações hipotéticas, apenas para ilustrar o planejamento.

**Decisão sobre o banco de dados:** manter o PostgreSQL **fora do cluster**, como serviço gerenciado (RDS, Cloud SQL ou Azure Database), com réplica e backups. Rodar bancos dentro do Kubernetes é possível (StatefulSet + PVC + operadores), mas exige maturidade que a equipe ainda não tem.

### 6.5 Arquitetura proposta

```
                         ┌──────── Cluster Kubernetes gerenciado (3+ nós, multi-AZ) ─────────┐
                         │                                                                   │
Usuários ─HTTPS─► LB da ─┼─► Gateway (Envoy Gateway / implementação Gateway API)             │
                 nuvem   │      │ HTTPRoute: /           /checkout          /api/catalogo     │
                         │      ▼                        ▼                  ▼                 │
                         │  ┌ ns: prod ───────────────────────────────────────────────────┐  │
                         │  │ Deploy "loja-web"   Deploy "checkout"   Deploy "catalogo"   │  │
                         │  │  HPA 3–15 Pods       HPA 3–10 Pods       HPA 2–8 Pods       │  │
                         │  │  Service ClusterIP   Service ClusterIP   Service ClusterIP  │  │
                         │  │  ConfigMap/Secret    ConfigMap/Secret    ConfigMap/Secret   │  │
                         │  │  NetworkPolicy: só o checkout acessa o banco de pagamentos  │  │
                         │  └─────────────────────────────────────────────────────────────┘  │
                         │  ┌ ns: observabilidade ─┐   ┌ ns: argocd ─┐   ns: homolog (cópia)  │
                         │  │ Prometheus, Grafana, │   │ Argo CD     │                        │
                         │  │ Loki, OpenTelemetry  │   └─────────────┘                        │
                         │  └──────────────────────┘                                          │
                         └──────────────────────────────┬────────────────────────────────────┘
                                                        │ (rede privada)
                                        PostgreSQL gerenciado (primário + réplica)
    Git (código + manifests) ──► CI (build, testes, scan) ──► Registry ──► Argo CD ──► cluster
```

### 6.6 Como os recursos do Kubernetes resolvem os problemas

| Problema | Recurso / prática Kubernetes | Efeito esperado |
|---|---|---|
| P1 Picos | **HPA** + **Cluster Autoscaler/Karpenter** | Réplicas e nós aumentam automaticamente e diminuem após o pico |
| P2 Deploys arriscados | **Deployment com Rolling Update**, *readiness probes*, `rollout undo`; **canary** no checkout | Deploys em horário comercial, sem downtime, com rollback em segundos |
| P3 Ambientes diferentes | **Imagens imutáveis** + **Namespaces** + **ConfigMaps** por ambiente | A mesma imagem promovida de homolog para prod |
| P4 Recuperação manual | **ReplicaSet** + **liveness probe** + reagendamento entre nós | Pods travados são reiniciados ou substituídos sem intervenção humana |
| P5 Senhas dispersas | **Secrets** com criptografia em repouso, **RBAC**, integração com cofre (External Secrets) | Credenciais centralizadas, com acesso auditável |
| P6 Ociosidade | **requests/limits** e empacotamento pelo scheduler; escala a zero de nós ociosos | Melhor uso da capacidade contratada |
| P7 Acoplamento | Microsserviços em **Deployments separados**, **Services** e **NetworkPolicies** | Falha no admin não derruba o checkout |
| P8 Visibilidade | Prometheus, Grafana, Loki, OpenTelemetry | Métricas, logs e alertas centralizados |

### 6.7 Resultados esperados (qualitativos)

Como o caso é simulado, os resultados são expressos como **metas a serem medidas**, e não como números obtidos. Indicadores sugeridos, baseados nas métricas **DORA**:

- **Frequência de deploy**: de mensal para semanal ou diária.
- **Lead time para mudanças**: redução de dias para horas.
- **Taxa de falha em mudanças**: redução, graças ao canary e às *probes*.
- **Tempo de restauração (MTTR)**: de horas (intervenção manual) para minutos (auto-healing e rollback).
- **Disponibilidade** em datas de pico: meta de SLO de, por exemplo, 99,9% no checkout.
- **Custo por pedido** em infraestrutura: acompanhar se a escala elástica reduz a ociosidade.

### 6.8 Dificuldades e custos da adoção

| Categoria | Dificuldades e custos |
|---|---|
| **Pessoas** | Curva de aprendizado; necessidade de capacitação ou contratação (SRE/DevOps); mudança cultural (o maior desafio segundo a CNCF, 2026) |
| **Financeiro** | Taxa do *control plane* gerenciado (cobrada por hora por cluster nos principais provedores), nós, balanceadores, armazenamento, tráfego, ferramentas de observabilidade |
| **Técnico** | Adaptar a aplicação: logs em stdout, *health checks*, ausência de estado local (sessões no Redis), *graceful shutdown* |
| **Operacional** | Atualizar o cluster a cada ~4 meses para acompanhar o suporte das versões; gerenciar *add-ons* (ex.: a migração forçada do Ingress NGINX em 2026 é um exemplo real desse custo) |
| **Segurança** | Nova superfície de ataque (API Server, RBAC, imagens); exige políticas e varreduras |
| **Risco de superengenharia** | Se o tráfego fosse estável e pequeno, um PaaS poderia ser mais barato. A decisão deve considerar o tamanho do problema |

**Conclusão do caso:** para a ViaFácil, os problemas de **sazonalidade, deploy e disponibilidade** justificam a adoção, desde que ela seja **gradual, com cluster gerenciado e com investimento em capacitação**.


---

## 7. Proposta de implementação prática (laboratório)

### 7.1 Objetivo do laboratório

Demonstrar, em ambiente local e reproduzível, o ciclo completo: **imagem Docker → Deployment → Service → Ingress/Gateway → ConfigMap/Secret → escala → falha e auto-healing → atualização e rollback**.

### 7.2 Aplicação proposta

Uma API web **mínima** chamada `k8s-demo`, em Node.js (Express) ou Python (Flask/FastAPI), com quatro endpoints:

| Endpoint | Retorno | Conceito demonstrado |
|---|---|---|
| `GET /` | Página com **versão**, **nome do Pod** (`HOSTNAME`) e **cor do tema** | Balanceamento (o nome do Pod muda a cada requisição), ConfigMap, versão |
| `GET /health` | `200 OK` | *liveness/readiness probes* |
| `GET /secret-check` | "Senha configurada: sim/não" (sem exibir o valor) | Secret |
| `POST /crash` | Encerra o processo | Auto-healing |

A **v1** exibe fundo azul e a **v2** fundo verde, o que torna o rolling update visível. Uma **v3 "quebrada"** (que falha na readiness) demonstra que o rollout para e que o rollback resolve.

### 7.3 Ferramentas

| Ferramenta | Papel | Observação |
|---|---|---|
| **Docker Desktop** ou Docker Engine | Construir a imagem | No Windows, usar WSL 2 |
| **Minikube** | Cluster local de um nó | Alternativas: **kind** (Kubernetes in Docker), **k3d/k3s** |
| **kubectl** | CLI de administração | Versão compatível com o cluster (±1 minor) |
| Editor (VS Code + extensão Kubernetes) | Edição de YAML | Opcional |
| **metrics-server** (addon do Minikube) | Métricas para `kubectl top` e HPA | `minikube addons enable metrics-server` |
| **Addon ingress** do Minikube **ou** um controlador Gateway API (ex.: Envoy Gateway) | Expor HTTP por host | Ver nota abaixo |
| Opcionais | **k9s** (painel no terminal), `minikube dashboard`, **hey**/**k6** (gerar carga), **Trivy** (scan da imagem), **Helm** | Para enriquecer a demonstração |

> **Nota sobre Ingress no laboratório.** Historicamente, o addon `ingress` do Minikube instala o controlador **ingress-nginx**, que foi **aposentado em março de 2026** (Cap. 5). Para um laboratório local e didático, isso é aceitável, mas convém **verificar a documentação do Minikube no momento da execução** e **mencionar a situação na apresentação**. Uma etapa bônus recomendada é repetir a exposição com a **Gateway API** (`Gateway` + `HTTPRoute`), o que mostra alinhamento com o estado atual do ecossistema.

**Requisitos mínimos sugeridos para a máquina:** 4 núcleos de CPU, 8 GB de RAM (recomendado: 16 GB) e cerca de 20 GB livres em disco.

### 7.4 Estrutura de arquivos sugerida

```
k8s-demo/
├── app/
│   ├── server.js            (ou app.py)
│   ├── package.json
│   └── Dockerfile           (multi-stage, usuário não-root)
├── k8s/
│   ├── 00-namespace.yaml
│   ├── 01-configmap.yaml
│   ├── 02-secret.yaml       (NÃO versionar com senha real; usar exemplo)
│   ├── 03-deployment.yaml
│   ├── 04-service.yaml
│   ├── 05-ingress.yaml      (ou 05-gateway.yaml + 06-httproute.yaml)
│   └── 07-hpa.yaml          (bônus)
└── README.md                (roteiro de execução)
```

### 7.5 Etapas do laboratório

| # | Etapa | Comandos principais (previsão) | Resultado esperado / evidência |
|---|---|---|---|
| 1 | **Preparar o ambiente** | `minikube start --cpus=2 --memory=4096` · `kubectl get nodes` | Nó `minikube` com status `Ready` |
| 2 | **Criar a imagem Docker** | `docker build -t k8s-demo:1.0 ./app` · `minikube image load k8s-demo:1.0` | Imagem disponível no cluster (sem precisar de registry público) |
| 3 | **Namespace** | `kubectl apply -f k8s/00-namespace.yaml` | Namespace `demo` criado |
| 4 | **ConfigMap e Secret** | `kubectl apply -f k8s/01-configmap.yaml -f k8s/02-secret.yaml` | `kubectl get cm,secret -n demo` lista os objetos |
| 5 | **Deployment** (3 réplicas, probes, requests/limits) | `kubectl apply -f k8s/03-deployment.yaml` · `kubectl get pods -n demo -o wide` | 3 Pods `Running` e `READY 1/1` |
| 6 | **Service** | `kubectl apply -f k8s/04-service.yaml` · `minikube service k8s-demo -n demo` | A aplicação abre no navegador; recarregando, o **nome do Pod alterna** |
| 7 | **Ingress / Gateway** | `minikube addons enable ingress` · `kubectl apply -f k8s/05-ingress.yaml` · ajustar `hosts` para `demo.local` (ou usar `minikube tunnel`) | Acesso via `http://demo.local` |
| 8 | **Escalabilidade** | `kubectl scale deploy/k8s-demo --replicas=5 -n demo` · (bônus) HPA + carga com `hey` · `kubectl get hpa -w` | 5 Pods; no bônus, réplicas sobem sob carga e descem depois |
| 9 | **Falha e auto-healing** | `kubectl delete pod <nome> -n demo` · `curl -X POST .../crash` · `kubectl get pods -n demo -w` | Pod substituto criado; contador `RESTARTS` incrementa; aplicação continua acessível |
| 10 | **Atualização (rolling update)** | `docker build -t k8s-demo:2.0 ...` · `minikube image load k8s-demo:2.0` · `kubectl set image deploy/k8s-demo app=k8s-demo:2.0 -n demo` · `kubectl rollout status ...` | Pods trocados gradualmente; tela muda de **azul para verde** sem indisponibilidade |
| 11 | **Falha de versão e rollback** | Implantar `k8s-demo:3.0-quebrada` · observar rollout travado · `kubectl rollout undo deploy/k8s-demo -n demo` · `kubectl rollout history ...` | Pods novos não ficam *Ready*, os antigos continuam servindo; rollback restaura a v2 |
| 12 | **Alterar configuração** | Editar o ConfigMap (cor) · `kubectl rollout restart deploy/k8s-demo -n demo` | Nova cor sem rebuild da imagem, o que demonstra a separação entre configuração e código |
| 13 | **Limpeza** | `kubectl delete namespace demo` · `minikube stop` | Ambiente limpo |

### 7.6 Evidências para a apresentação

- Prints ou gravação do terminal (`kubectl get pods -w` durante o auto-healing e o rolling update).
- Navegador mostrando a **alternância de Pods** e a **troca de cor** v1 → v2.
- Saída de `kubectl rollout history` antes e depois do rollback.
- (Bônus) Gráfico do HPA ou `kubectl top pods` durante o teste de carga.
- (Bônus) Relatório do **Trivy** sobre a imagem, ligando o laboratório ao capítulo de segurança.

### 7.7 Critérios de sucesso

| Conceito | Critério verificável |
|---|---|
| Imagem Docker | Imagem construída e executada no cluster |
| Deployment e Pods | 3 réplicas `Ready` com probes configuradas |
| Service | Tráfego distribuído entre Pods |
| Ingress / Gateway | Acesso por nome de host |
| ConfigMap e Secret | Valores lidos pela aplicação sem estar na imagem |
| Escalabilidade | Mudança de 3 → 5 réplicas (manual) e/ou via HPA |
| Auto-healing | Pod excluído ou derrubado é substituído automaticamente |
| Update / Rollback | v1 → v2 sem downtime; v3 revertida com `rollout undo` |

### 7.8 Extensões possíveis (próximas etapas)

1. Pipeline de **CI/CD** com GitHub Actions: build, testes, scan e push da imagem, seguidos de deploy no cluster.
2. **GitOps** com Argo CD observando a pasta `k8s/`.
3. Empacotamento com **Helm** ou **Kustomize** (ambientes `dev` e `prod`).
4. Adição de um segundo microsserviço e uma **NetworkPolicy** entre eles.
5. Canary com pesos na Gateway API.


---

## 8. Segurança e boas práticas

📘 A documentação oficial organiza a segurança *cloud native* em camadas, os **"4C"**: *Cloud* → *Cluster* → *Container* → *Code*. Cada camada depende da segurança da camada externa (KUBERNETES, 2026e).

```
┌─────────────────────── Cloud / Datacenter ───────────────────────┐
│  ┌──────────────────────── Cluster ───────────────────────────┐  │
│  │  ┌────────────────── Container ──────────────────────┐     │  │
│  │  │  ┌──────────── Code ────────────┐                 │     │  │
│  │  │  │ dependências, TLS, validação │                 │     │  │
│  │  │  └──────────────────────────────┘                 │     │  │
│  │  │ imagem mínima, não-root, scan, assinatura         │     │  │
│  │  └───────────────────────────────────────────────────┘     │  │
│  │ RBAC, NetworkPolicy, Pod Security, Secrets, audit          │  │
│  └────────────────────────────────────────────────────────────┘  │
│ IAM, rede privada, acesso ao API Server, criptografia de disco   │
└──────────────────────────────────────────────────────────────────┘
```

### 8.1 Gerenciamento de Secrets

- Por padrão, Secrets ficam no etcd **apenas em base64**. Para protegê-los, é preciso **habilitar a criptografia em repouso** (`EncryptionConfiguration`, de preferência com provedor **KMS**). Serviços gerenciados costumam oferecer essa opção.
- Restringir com **RBAC** quem pode executar `get`, `list` e `watch` em Secrets. A permissão de `list` também revela o conteúdo.
- **Nunca versionar** Secrets reais no Git. Alternativas: **External Secrets Operator** (integra com AWS Secrets Manager, Azure Key Vault, HashiCorp Vault), **Sealed Secrets** ou **SOPS**.
- Preferir montar Secrets como **arquivos** (volume) em vez de variáveis de ambiente quando possível, porque variáveis podem vazar em logs e *dumps*.
- Fazer **rotação** periódica das credenciais.

### 8.2 Controle de acesso: RBAC

📘 O **RBAC** (*Role-Based Access Control*) define **quem** (usuário, grupo ou ServiceAccount) pode fazer **o quê** (verbos `get`, `create`, `delete`…) em **quais recursos**:

| Objeto | Escopo |
|---|---|
| `Role` / `RoleBinding` | Um Namespace |
| `ClusterRole` / `ClusterRoleBinding` | Todo o cluster |

🧪 Permitir que a pipeline de CI apenas atualize Deployments no namespace `loja`:

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata: { name: deployer, namespace: loja }
rules:
  - apiGroups: ["apps"]
    resources: ["deployments"]
    verbs: ["get", "list", "patch", "update"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata: { name: ci-deployer, namespace: loja }
subjects:
  - kind: ServiceAccount
    name: ci-pipeline
    namespace: loja
roleRef: { kind: Role, name: deployer, apiGroup: rbac.authorization.k8s.io }
```

### 8.3 Princípio do menor privilégio

- Evitar `cluster-admin` para pessoas e pipelines. Conceder apenas os verbos e recursos necessários.
- Uma **ServiceAccount por aplicação**, com `automountServiceAccountToken: false` quando a aplicação não acessa a API.
- No contêiner: `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true`, remover *capabilities* (`drop: ["ALL"]`) e usar perfil `seccompProfile: RuntimeDefault`.
- Aplicar os **Pod Security Standards** (níveis `privileged`, `baseline`, `restricted`) por namespace via **Pod Security Admission**. Ele substituiu a antiga PodSecurityPolicy, removida na v1.25.

```yaml
# Namespace com política "restricted" obrigatória
metadata:
  name: loja
  labels:
    pod-security.kubernetes.io/enforce: restricted
```

```yaml
# securityContext recomendado no contêiner
securityContext:
  runAsNonRoot: true
  allowPrivilegeEscalation: false
  readOnlyRootFilesystem: true
  capabilities: { drop: ["ALL"] }
  seccompProfile: { type: RuntimeDefault }
```

### 8.4 Segurança de imagens

- Usar **imagens base mínimas** (distroless, Alpine, Chainguard/Wolfi) para reduzir a superfície de ataque.
- **Builds multi-stage**: compiladores e ferramentas não vão para a imagem final.
- **Varredura de vulnerabilidades** na pipeline (**Trivy**, Grype) com falha do build para severidades críticas.
- **Fixar versões** (tag específica ou *digest* `@sha256:`), nunca `latest` em produção.
- **Assinatura e verificação** (Sigstore **cosign**) e geração de **SBOM**. Políticas de admissão (**Kyverno**, **OPA Gatekeeper** ou a nativa **ValidatingAdmissionPolicy**) podem bloquear imagens não assinadas ou de registries não autorizados.
- Usar registries privados com controle de acesso.

### 8.5 Network Policies

📘 Por padrão, **todo Pod pode falar com todo Pod** do cluster. As **NetworkPolicies** funcionam como firewall entre Pods (por labels, namespaces e portas) e exigem um **plugin CNI compatível** (Calico, Cilium etc.). A abordagem recomendada é **negar tudo por padrão** e liberar apenas o necessário.

```yaml
# 1) Nega toda entrada no namespace
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: default-deny-ingress, namespace: loja }
spec:
  podSelector: {}
  policyTypes: ["Ingress"]
---
# 2) Permite que apenas o "web" acesse o "checkout" na porta 8080
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: allow-web-to-checkout, namespace: loja }
spec:
  podSelector: { matchLabels: { app: checkout } }
  ingress:
    - from: [{ podSelector: { matchLabels: { app: web } } }]
      ports: [{ port: 8080, protocol: TCP }]
```

### 8.6 Atualizações e correção de vulnerabilidades

- Manter o cluster numa **versão suportada**. Cada *minor* tem cerca de 14 meses de correções. 🏢 Exemplo: a v1.34 chegou ao fim de vida em 27/10/2026 (KUBERNETES, 2026f).
- Atualizar o *control plane* primeiro e depois os nós, respeitando a política de *version skew*. Testar em homologação antes.
- Atualizar **componentes adicionais** (CNI, controladores de entrada, operadores). 🏢 O caso do Ingress NGINX mostra que um componente sem manutenção vira risco de segurança.
- Reconstruir imagens periodicamente para incorporar correções da imagem base.
- Acompanhar os boletins oficiais de segurança (*Kubernetes Security Announcements* e o feed de CVEs em kubernetes.io).

### 8.7 Boas práticas de configuração e gerenciamento

| Prática | Motivo |
|---|---|
| Definir **requests/limits** e **ResourceQuota** | Evitar que um serviço esgote o nó ("vizinho barulhento") |
| Configurar **probes** de liveness/readiness/startup | Auto-healing e deploys sem erro |
| **Labels** padronizadas (`app.kubernetes.io/name`, `version`) | Organização, seleção e observabilidade |
| Manifests **no Git** (GitOps), nunca alterações manuais em produção | Rastreabilidade e reprodutibilidade |
| **Audit logging** no API Server | Investigação de incidentes |
| Restringir o acesso ao **API Server** (rede privada, SSO/OIDC) | Ele é o alvo mais crítico |
| **Backup do etcd** ou dos recursos (ex.: Velero) | Recuperação de desastres |
| **PodDisruptionBudget** e múltiplas réplicas | Disponibilidade durante manutenções |
| Avaliar o cluster com o **CIS Kubernetes Benchmark** (ferramenta *kube-bench*) | Verificação de conformidade |


---

## 9. Relação com a disciplina de Integração

O Kubernetes é, em essência, uma **plataforma de integração**: ele conecta aplicações entre si, conecta o código à infraestrutura e conecta a equipe de desenvolvimento à de operações.

### 9.1 Integração entre aplicações e serviços

- **Services e DNS interno** permitem que um serviço encontre outro pelo nome (`http://checkout.loja.svc.cluster.local`) sem conhecer IPs. É a descoberta de serviços (*service discovery*) nativa.
- **ExternalName** e Services sem seletor integram sistemas **fora** do cluster, como bancos gerenciados e sistemas legados.
- **Gateway API / Ingress** funcionam como ponto único de entrada (*edge*) e permitem compor um **API Gateway**.
- Sistemas de mensageria (Kafka via operador Strimzi, RabbitMQ, NATS) rodam no próprio cluster para **integração assíncrona**.

### 9.2 Comunicação entre microsserviços

| Estilo | Exemplo no Kubernetes |
|---|---|
| Síncrono (REST/gRPC) | Serviço `web` chama `checkout` via Service `ClusterIP` |
| Assíncrono (eventos) | `checkout` publica "pedido criado" num tópico Kafka; `estoque` e `notificacao` consomem |
| Com *service mesh* | Istio ou Linkerd adicionam mTLS automático, *retries*, *timeouts*, *circuit breaking* e métricas por chamada |

As **NetworkPolicies** definem, de forma declarativa, **quais integrações são permitidas**, o que funciona como um "contrato de rede" entre serviços.

### 9.3 Automatização de processos

- O **modelo declarativo** e os **controladores** automatizam tarefas operacionais (escala, recuperação, implantação).
- **Operators** (CRDs + controladores customizados) automatizam conhecimento operacional específico, como backup e failover de bancos de dados.
- **Jobs** e **CronJobs** substituem *scripts* de *cron* em servidores, por exemplo para integrações batch noturnas e sincronização de dados.

### 9.4 Integração com pipelines CI/CD

```
 Dev ──push──► Git ──► CI (GitHub Actions / GitLab CI / Jenkins)
                         │ 1. testes unitários e de integração
                         │ 2. docker build (imagem versionada: app:1.4.2 ou :sha)
                         │ 3. scan (Trivy) + assinatura (cosign) + SBOM
                         │ 4. push para o registry
                         ▼
               Repositório de manifests (Helm/Kustomize) ◄── atualiza tag da imagem
                         │
                         ▼   CD: "push" (kubectl/helm na pipeline)
               Argo CD / Flux   ou "pull" (GitOps: o cluster sincroniza com o Git)
                         │
                         ▼
               Cluster ── homolog ──(aprovação/testes)──► prod (rolling/canary)
                         │
                         ▼
               Observabilidade (Prometheus/Grafana) ──► feedback ──► Dev
```

- **CI** garante que cada mudança gere uma imagem testada e imutável.
- **CD** aplica o estado desejado ao cluster. No **GitOps**, o Git é a única fonte de verdade e qualquer divergência é corrigida automaticamente, o mesmo princípio de reconciliação do Kubernetes aplicado à entrega.
- A **promoção entre ambientes** é a mesma imagem com configuração diferente (ConfigMaps/Secrets por namespace ou cluster).

### 9.5 Implantação e gerenciamento de aplicações

As estratégias do Cap. 5.3 (rolling, blue-green, canary) e o rollback integram a entrega com a operação e reduzem o risco de cada mudança. Ferramentas como **Helm** (pacotes "charts") padronizam a instalação de aplicações e dependências.

### 9.6 Integração entre desenvolvimento e operações (DevOps)

| Antes (silos) | Com Kubernetes + DevOps |
|---|---|
| Dev entrega um pacote; Ops instala manualmente | Dev entrega **imagem + manifest**; a pipeline implanta |
| Ambientes divergentes | Mesmo artefato em todos os ambientes |
| Conhecimento operacional em documentos | Conhecimento em **código** (YAML, Helm, Operators) |
| Incidentes resolvidos manualmente | Auto-healing, rollback e alertas automatizados |

Esse modelo é a base da **Engenharia de Plataforma** (*Platform Engineering*): uma equipe constrói sobre o Kubernetes uma **plataforma interna** de autoatendimento, por exemplo com Backstage, para que os desenvolvedores implantem com segurança sem dominar todos os detalhes do cluster.

### 9.7 Fluxo moderno de entrega com Kubernetes (síntese)

1. O desenvolvedor abre um *pull request*.
2. A CI testa, constrói a imagem, faz o scan e publica.
3. O manifest é atualizado no Git (nova tag).
4. O Argo CD sincroniza a mudança em homologação; testes automatizados validam.
5. Após aprovação, a promoção para produção acontece via canary (10% → 50% → 100%).
6. As métricas são monitoradas; se a taxa de erro subir, ocorre rollback automático.
7. O feedback volta à equipe.

---

## 10. Considerações finais

Este estudo mostrou que o Kubernetes resolve um problema real e crescente: **operar aplicações conteinerizadas em escala, de forma automática e confiável**. A plataforma se apoia no **modelo declarativo** e nos **laços de reconciliação**. Sua arquitetura (API Server, etcd, scheduler, controladores, kubelet, kube-proxy) foi desenhada para que cada componente tenha responsabilidade única e se comunique por uma API central.

Os recursos estudados (Deployments, Services, Ingress/Gateway API, ConfigMaps, Secrets, Namespaces, volumes persistentes) oferecem respostas diretas a necessidades de disponibilidade, escala e configuração. O estudo de caso simulado mostrou, porém, que a adoção **não é gratuita**: exige capacitação, mudança cultural, custos de operação e atualização constante. O episódio da aposentadoria do Ingress NGINX (2025–2026) ilustra bem isso, porque mostra que o ecossistema evolui e que manter-se atualizado faz parte do custo.

Para a disciplina de Integração, o Kubernetes é relevante porque **integra serviços** (DNS, Services, mensageria), **integra processos** (CI/CD, GitOps) e **integra equipes** (DevOps). Ele está no centro de um fluxo moderno de entrega de software.

**Próximas etapas do trabalho:**
1. Executar o laboratório do Cap. 7 e coletar evidências.
2. (Opcional) Adicionar CI/CD e Gateway API ao laboratório.
3. Preparar a apresentação com diagramas da arquitetura, demonstração ao vivo (auto-healing e rollback) e discussão do estudo de caso.

---

## 11. Referências bibliográficas

> Links acessados em novembro de 2026. As referências estão em formato próximo à ABNT NBR 6023; ajuste conforme a exigência da instituição.

**Documentação oficial e fontes primárias**

- KUBERNETES. **Overview** (O que é Kubernetes). Documentação oficial, 2026a. Disponível em: <https://kubernetes.io/docs/concepts/overview/>.
- KUBERNETES. **Kubernetes v1.37: Garhwal**. Blog oficial, 26 ago. 2026b. Disponível em: <https://kubernetes.io/blog/2026/08/26/kubernetes-v1-37-release/>.
- KUBERNETES. **Cluster Architecture** e **Kubernetes Components**. Documentação oficial, 2026c. Disponível em: <https://kubernetes.io/docs/concepts/architecture/> e <https://kubernetes.io/docs/concepts/overview/components/>.
- KUBERNETES. **Horizontal Pod Autoscaling**. Documentação oficial, 2026d. Disponível em: <https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/>.
- KUBERNETES. **Overview of Cloud Native Security** e **Security Checklist**. Documentação oficial, 2026e. Disponível em: <https://kubernetes.io/docs/concepts/security/> e <https://kubernetes.io/docs/concepts/security/security-checklist/>.
- KUBERNETES. **Releases** (versões e ciclo de suporte). 2026f. Disponível em: <https://kubernetes.io/releases/>.
- KUBERNETES. **Workloads: Pods, Deployments, ReplicaSet**. Disponível em: <https://kubernetes.io/docs/concepts/workloads/>.
- KUBERNETES. **Services, Load Balancing, and Networking** (Service, Ingress, Gateway API, NetworkPolicy). Disponível em: <https://kubernetes.io/docs/concepts/services-networking/>.
- KUBERNETES. **Configuration** (ConfigMaps, Secrets, gerenciamento de recursos). Disponível em: <https://kubernetes.io/docs/concepts/configuration/>.
- KUBERNETES. **Storage** (Persistent Volumes). Disponível em: <https://kubernetes.io/docs/concepts/storage/persistent-volumes/>.
- KUBERNETES. **Using RBAC Authorization**. Disponível em: <https://kubernetes.io/docs/reference/access-authn-authz/rbac/>.
- KUBERNETES. **Pod Security Standards**. Disponível em: <https://kubernetes.io/docs/concepts/security/pod-security-standards/>.
- KUBERNETES. **Encrypting Confidential Data at Rest**. Disponível em: <https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/>.
- KUBERNETES. **Ingress NGINX Retirement: What You Need to Know**. Blog oficial, 11 nov. 2025. Disponível em: <https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/>.
- KUBERNETES. **Kubernetes v1.35: Timbernetes**. Blog oficial, 17 dez. 2025. Disponível em: <https://kubernetes.io/blog/2025/12/17/kubernetes-v1-35-release/>.
- KUBERNETES. **Kubernetes 1.24: Stargazer** (remoção do dockershim). Blog oficial, 3 maio 2022. Disponível em: <https://kubernetes.io/blog/2022/05/03/kubernetes-1-24-release-announcement/>.
- KUBERNETES. **10 Years of Kubernetes**. Blog oficial, 6 jun. 2024. Disponível em: <https://kubernetes.io/blog/2024/06/06/10-years-of-kubernetes/>.
- BURNS, B. **The History of Kubernetes & the Community Behind It**. Kubernetes Blog, 20 jul. 2018. Disponível em: <https://kubernetes.io/blog/2018/07/20/the-history-of-kubernetes-the-community-behind-it/>.
- GATEWAY API. **Kubernetes Gateway API** (documentação do projeto SIG Network). Disponível em: <https://gateway-api.sigs.k8s.io/>.
- MINIKUBE. **minikube start** (documentação). Disponível em: <https://minikube.sigs.k8s.io/docs/start/>.

**CNCF**

- CNCF. **Kubernetes Established as the De Facto "Operating System" for AI as Production Use Hits 82% in 2025 CNCF Annual Cloud Native Survey**. 20 jan. 2026. Disponível em: <https://www.cncf.io/announcements/2026/01/20/kubernetes-established-as-the-de-facto-operating-system-for-ai-as-production-use-hits-82-in-2025-cncf-annual-cloud-native-survey/>.
- CNCF. **The CNCF Annual Cloud Native Survey** (relatório). Disponível em: <https://www.cncf.io/reports/the-cncf-annual-cloud-native-survey/>.
- CNCF. **Kubernetes Is First CNCF Project To Graduate**. 6 mar. 2018. Disponível em: <https://www.cncf.io/announcements/2018/03/06/kubernetes-first-cncf-project-graduate/>.
- CNCF. **Case Studies**. Disponível em: <https://www.cncf.io/case-studies/>.

**Artigos e livros**

- VERMA, A. et al. Large-scale cluster management at Google with Borg. In: **Proceedings of the European Conference on Computer Systems (EuroSys)**, 2015. DOI: 10.1145/2741948.2741964.
- BURNS, B.; GRANT, B.; OPPENHEIMER, D.; BREWER, E.; WILKES, J. Borg, Omega, and Kubernetes. **ACM Queue**, v. 14, n. 1, 2016. Disponível em: <https://queue.acm.org/detail.cfm?id=2898444>.
- BURNS, B.; BEDA, J.; HIGHTOWER, K.; EVENSON, L. **Kubernetes: Up and Running**. 3. ed. Sebastopol: O'Reilly Media, 2022.
- LUKŠA, M. **Kubernetes in Action**. 2. ed. Shelter Island: Manning (consultar a edição disponível).
- FORSGREN, N.; HUMBLE, J.; KIM, G. **Accelerate: The Science of Lean Software and DevOps**. IT Revolution Press, 2018 (métricas DORA).
- WIGGINS, A. **The Twelve-Factor App**. Disponível em: <https://12factor.net/>.
- CENTER FOR INTERNET SECURITY. **CIS Kubernetes Benchmark**. Disponível em: <https://www.cisecurity.org/benchmark/kubernetes>.

---

### Nota de revisão (verificação de consistência)

- **Fatos datados e estatísticas** (2014, 2015, 2018, 2022, 2025, 2026; 82%/66%/628 respondentes; 66% em IA; 47% cultura) foram conferidos nas fontes oficiais listadas acima.
- **Números do Capítulo 6** são **hipotéticos** e identificados como tal. Nenhum resultado empresarial real foi atribuído.
- **Fatos voláteis** que podem mudar até a apresentação: versão atual do Kubernetes (v1.37 em nov./2026; a v1.38 é esperada para dezembro de 2026), comportamento do addon `ingress` do Minikube após a aposentadoria do Ingress NGINX e taxas dos serviços gerenciados. **Reconfirmar antes da entrega final.**
