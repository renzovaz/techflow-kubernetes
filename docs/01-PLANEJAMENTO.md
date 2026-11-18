# Etapa 1 — Planejamento do Projeto

> Base: pesquisa "Kubernetes: Fundamentos de Orquestração de Contêineres" ([00-PESQUISA.md](00-PESQUISA.md)).
> A empresa **TechFlow Solutions** é **fictícia** (simulação acadêmica). As operações da demonstração prática são **reais**, executadas em um cluster Minikube.

---

## 1. Título definitivo

**Kubernetes: Fundamentos de Orquestração de Contêineres — Estudo de caso da modernização da TechFlow Solutions**

## 2. Objetivo geral

Demonstrar, por meio de um estudo de caso e de uma implementação funcional em um cluster Kubernetes local, como a orquestração de contêineres resolve problemas de disponibilidade, escalabilidade, implantação e padronização de ambientes de uma aplicação web.

## 3. Objetivos específicos

1. Contextualizar os problemas operacionais de uma empresa que executa contêineres manualmente.
2. Explicar a arquitetura do Kubernetes (Control Plane, Worker Nodes, Pods) relacionando cada componente a um problema da empresa.
3. Desenvolver uma aplicação web conteinerizada (TechFlow Portal) projetada para tornar visível o comportamento do cluster.
4. Implantar a aplicação com **Deployment**, expô-la com **Service** e configurá-la com **ConfigMap** e **Secret**.
5. Demonstrar ao vivo: **escala de 1 → 3 réplicas**, **balanceamento** pelo Service, **auto-healing**, **rolling update** e **rollback**.
6. Discutir segurança, boas práticas, resultados esperados e limitações da adoção.

## 4. Problema empresarial

A TechFlow Solutions é uma empresa (fictícia) de software, com cerca de 80 colaboradores, que oferece o **TechFlow Portal**: uma plataforma web usada por clientes corporativos para acompanhar pedidos e chamados de suporte.

A aplicação já está em contêineres Docker, mas eles são **executados manualmente** com `docker run` em três servidores virtuais. A equipe enfrenta:

| # | Problema (pedido do enunciado) | Como aparece no dia a dia da TechFlow |
|---|---|---|
| P1 | Dificuldade para gerenciar múltiplos contêineres | Cada servidor tem contêineres iniciados à mão; ninguém sabe ao certo quantos estão rodando e onde |
| P2 | Indisponibilidade quando instâncias falham | Se um contêiner cai de madrugada, só volta quando alguém percebe e executa `docker start` |
| P3 | Dificuldade de aumentar a capacidade | No fechamento mensal, o acesso cresce; criar novos contêineres e ajustar o Nginx leva horas |
| P4 | Implantação manual de versões | Deploy por SSH, servidor por servidor, à noite; não há rollback simples |
| P5 | Falta de padronização dos ambientes | Arquivos `.env` diferentes em cada servidor; senhas em texto puro |
| P6 | Dificuldade de manter a disponibilidade | Uma atualização ou falha derruba parte do serviço |

## 5. Justificativa

- **Técnica:** o Kubernetes é o padrão de mercado para orquestração (82% dos usuários de contêineres o utilizam em produção — CNCF, 2026) e oferece nativamente os mecanismos que faltam à TechFlow: estado desejado, reconciliação, réplicas, Service, probes, rollout e rollback.
- **Acadêmica (disciplina de Integração):** o projeto integra aplicação ↔ infraestrutura (manifests declarativos), serviço ↔ serviço (Service/DNS), configuração ↔ código (ConfigMap/Secret) e desenvolvimento ↔ operações (DevOps).
- **Didática:** a aplicação foi construída para **mostrar** o cluster: cada requisição exibe qual Pod respondeu, qual versão está em execução e qual configuração foi recebida.

## 6. Escopo

**Dentro do escopo**
- Aplicação web simples (Node.js sem dependências externas + HTML/CSS/JS).
- Imagem Docker multi-stage, usuário não-root.
- Cluster local **Minikube** (um nó), administrado com **kubectl**.
- Manifests: Namespace, ConfigMap, Secret, Deployment, Service (NodePort).
- Opcionais: Ingress (addon do Minikube), HPA (addon metrics-server).
- Demonstrações: implantação, Pods/Deployment, escala 1→3, Service, ConfigMap/Secret, auto-healing, update e rollback.
- Apresentação HTML com simulações visuais **identificadas como simulações**.

**Fora do escopo**
- Cluster multi-nó em nuvem, banco de dados, CI/CD completo, service mesh, Gateway API (citados como evolução).
- Medições de desempenho em produção (os resultados para a empresa são **esperados**, não medidos).

## 7. Arquitetura da solução

### 7.1 Antes (situação atual simulada)

```
Usuários ──► Nginx (manual) ──► VM1: docker run portal
                            ├─► VM2: docker run portal
                            └─► VM3: docker run portal
             .env diferente em cada VM · deploy por SSH · restart manual
```

### 7.2 Proposta para a TechFlow (produção — visão alvo)

```
Usuários ─HTTPS─► Ingress/Gateway ─► Service "techflow-portal" ─► Pods (Deployment, N réplicas, HPA)
                                                                   ▲ ConfigMap  ▲ Secret
Cluster gerenciado multi-zona · Namespaces dev/homolog/prod · CI/CD → registry → kubectl/Argo CD
```

### 7.3 Implementação do laboratório (o que será demonstrado)

```
 Notebook do apresentador
 ┌──────────────────────────────────────────────────────────────────────┐
 │ docker build ─► imagem techflow-portal:1.0.0 / 2.0.0 / 3.0.0-bug    │
 │        │ minikube image load                                         │
 │ ┌──────▼───────────── Minikube (cluster de 1 nó) ─────────────────┐  │
 │ │ Namespace: techflow                                             │  │
 │ │  ConfigMap portal-config ─┐   Secret portal-secret ─┐           │  │
 │ │                           ▼                         ▼           │  │
 │ │  Deployment techflow-portal ─► ReplicaSet ─► Pod Pod Pod        │  │
 │ │                                               ▲   ▲   ▲         │  │
 │ │  Service techflow-portal (NodePort 30080) ────┴───┴───┘         │  │
 │ └──────────────────────────────▲──────────────────────────────────┘  │
 │ navegador ── minikube service ─┘    terminal ── kubectl              │
 └──────────────────────────────────────────────────────────────────────┘
```

## 8. Tecnologias e justificativa

| Tecnologia | Por que foi escolhida |
|---|---|
| **Docker** | Constrói a imagem da aplicação (padrão OCI) — o "pacote" que o Kubernetes executa |
| **Minikube** | Cluster Kubernetes real e completo em uma única máquina; ideal para aula, sem custo de nuvem |
| **kubectl** | CLI oficial para enviar o estado desejado ao API Server e inspecionar o cluster |
| **Node.js (módulo `http` nativo)** | Backend mínimo, sem `npm install`, imagem pequena; expõe dados do Pod via API |
| **HTML/CSS/JS** | Interface que consulta a API a cada segundo e mostra qual Pod respondeu |
| **YAML (manifests)** | Infraestrutura como código, versionável no Git |
| **Downward API** | Injeta nome do Pod, nó e IP como variáveis — torna o balanceamento visível |

## 9. Funcionamento da demonstração prática

A interface do **TechFlow Portal** exibe em tempo real:
- **Pod que respondeu** (nome e IP) e histórico das últimas requisições → evidencia o balanceamento do Service;
- **Versão** da aplicação (v1 azul, v2 verde) → evidencia rolling update e rollback;
- **Mensagem, ambiente e nome da empresa** vindos do **ConfigMap**;
- **Status do Secret** (configurado ou não + impressão digital SHA-256 curta, nunca o valor);
- Botão **"Simular falha"** → encerra o processo do contêiner (o kubelet reinicia).

| # | Demonstração | Recurso K8s | Problema resolvido | Resultado observável |
|---|---|---|---|---|
| D1 | Build da imagem e implantação | Docker, Deployment, Pod | P1, P5 | Pod `Running`, portal abre no navegador |
| D2 | Pods gerenciados pelo Deployment | Deployment → ReplicaSet → Pod | P1 | `kubectl get deploy,rs,pods` mostra a hierarquia |
| D3 | Escala 1 → 3 | `kubectl scale`, ReplicaSet | P3 | 3 Pods; portal alterna entre eles |
| D4 | Service e balanceamento | Service NodePort, EndpointSlice | P3, P6 | Histórico mostra Pods diferentes respondendo |
| D5 | ConfigMap e Secret | ConfigMap, Secret, `envFrom` | P5 | Mensagem muda sem rebuild; segredo não aparece na imagem |
| D6 | Auto-healing | ReplicaSet, kubelet, probes | P2, P6 | Pod excluído é recriado; contêiner derrubado é reiniciado |
| D7 | Update e rollback | Rolling update, `rollout undo` | P4, P6 | v1→v2 sem queda; v3 defeituosa é contida e revertida |

**Diferenciação obrigatória na apresentação:**
- 🟢 **Execução real** — terminal e navegador conectados ao Minikube durante a aula.
- 🟣 **Simulação visual** — animações nos slides que ilustram o conceito; rotuladas como "Simulação".

## 10. Entregáveis

| Etapa | Entregável | Local |
|---|---|---|
| 1 | Planejamento | `docs/01-PLANEJAMENTO.md` |
| 2 | Aplicação, Dockerfile, manifests, scripts, instalação | `app/`, `k8s/`, `scripts/`, `README.md` |
| 3 | Apresentação HTML | `apresentacao/index.html` |
| 4 | Roteiro, glossário, guia da demo, YAML explicado, perguntas | `docs/02` a `docs/06` |
