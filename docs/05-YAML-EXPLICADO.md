# Arquivos YAML explicados

Todo objeto Kubernetes tem a mesma estrutura:

| Campo | Significado |
|---|---|
| `apiVersion` | Grupo e versão da API (`v1`, `apps/v1`, `networking.k8s.io/v1`...) |
| `kind` | Tipo do objeto (Deployment, Service...) |
| `metadata` | Nome, namespace, labels e annotations |
| `spec` | **Estado desejado**, escrito por nós |
| `status` | **Estado atual**, preenchido pelo Kubernetes (não aparece nos arquivos) |

Os arquivos são aplicados em ordem alfabética por `kubectl apply -f k8s/`. Por isso os prefixos `00-` a `04-` garantem que o Namespace exista antes dos demais objetos.

---

## 00-namespace.yaml

```yaml
kind: Namespace
metadata:
  name: techflow
  labels:
    pod-security.kubernetes.io/enforce: restricted
```

- Cria o espaço lógico `techflow`. Todos os outros objetos usam `namespace: techflow`.
- O label `pod-security.kubernetes.io/enforce: restricted` ativa o **Pod Security Admission** no nível mais rígido: Pods que rodem como root, peçam privilégios ou não definam seccomp são **recusados** pelo API Server.
- **Por que no projeto:** isola o laboratório e demonstra uma prática de segurança real.
- **Limpeza:** `kubectl delete namespace techflow` remove tudo de uma vez.

## 01-configmap.yaml

```yaml
kind: ConfigMap
metadata: { name: portal-config, namespace: techflow }
data:
  COMPANY_NAME: "TechFlow Solutions"
  APP_ENVIRONMENT: "producao"
  WELCOME_MESSAGE: "Bem-vindo ao TechFlow Portal, agora orquestrado pelo Kubernetes!"
  LOG_LEVEL: "info"
```

- Pares chave-valor de configuração **não sensível**.
- Cada chave vira uma variável de ambiente no contêiner (via `envFrom` no Deployment).
- `LOG_LEVEL` é usado de verdade pela aplicação: com `debug`, cada requisição a `/api/info` aparece em `kubectl logs`.
- **Problema resolvido:** P5. Em outro ambiente, basta outro ConfigMap; a imagem é a mesma.

## 02-secret.yaml

```yaml
kind: Secret
type: Opaque
stringData:
  DATABASE_PASSWORD: "senha-de-laboratorio-123"
  API_TOKEN: "token-exemplo-techflow-0001"
```

- `stringData` aceita texto puro. O API Server converte para `data` em **base64**.
- `type: Opaque` significa dados genéricos (há tipos específicos, como `kubernetes.io/tls`).
- Os valores são **de exemplo**. Em um projeto real, este arquivo não iria para o Git: o Secret seria criado pela pipeline ou sincronizado de um cofre (External Secrets, Sealed Secrets, Vault).
- A aplicação nunca exibe o valor, apenas `configurado`, o tamanho e um SHA-256 de 8 caracteres.

## 03-deployment.yaml (o arquivo principal)

### Cabeçalho e estratégia

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: techflow-portal
  annotations:
    kubernetes.io/change-cause: "v1.0.0 - implantacao inicial"
spec:
  replicas: 1
  revisionHistoryLimit: 10
  progressDeadlineSeconds: 60
  minReadySeconds: 3
  selector:
    matchLabels:
      app: techflow-portal
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
```

| Campo | Para que serve | Efeito na demo |
|---|---|---|
| `change-cause` | Texto exibido em `kubectl rollout history` | Mostra "v1.0.0 - implantacao inicial" |
| `replicas: 1` | Número de Pods desejados | Começa com 1; a demo escala para 3 |
| `revisionHistoryLimit` | Quantos ReplicaSets antigos guardar | Permite o `rollout undo` |
| `progressDeadlineSeconds: 60` | Tempo máximo sem progresso | A v3-bug é marcada como falha em ~1 min |
| `minReadySeconds: 3` | Tempo pronto antes de contar como disponível | Deixa o rolling update visível, Pod a Pod |
| `selector.matchLabels` | Quais Pods pertencem ao Deployment | Deve coincidir com os labels do template |
| `maxSurge: 1` | Pode criar 1 Pod além do desejado durante o update | Sobe 1 Pod novo por vez |
| `maxUnavailable: 0` | Nunca reduzir a capacidade disponível | **Zero downtime**; com a v3-bug, nenhum Pod v2 é removido |

### Template do Pod: segurança

```yaml
  template:
    metadata:
      labels: { app: techflow-portal }
    spec:
      automountServiceAccountToken: false
      securityContext:
        runAsNonRoot: true
        runAsUser: 1000
        seccompProfile: { type: RuntimeDefault }
```

- `template` é o **molde** de cada Pod. Qualquer mudança aqui (imagem, env) gera um novo ReplicaSet, ou seja, uma nova revisão.
- `automountServiceAccountToken: false`: a aplicação não acessa a API do Kubernetes, então não recebe credenciais (menor privilégio).
- `runAsNonRoot` / `runAsUser: 1000`: processo sem privilégio de root. O usuário `node` da imagem tem UID 1000.
- `seccompProfile: RuntimeDefault`: filtro de chamadas de sistema do runtime.

### Contêiner

```yaml
      containers:
        - name: portal
          image: techflow-portal:1.0.0
          imagePullPolicy: IfNotPresent
          ports:
            - { name: http, containerPort: 8080 }
          envFrom:
            - configMapRef: { name: portal-config }
            - secretRef:    { name: portal-secret }
          env:
            - name: POD_NAME
              valueFrom: { fieldRef: { fieldPath: metadata.name } }
            # POD_NAMESPACE, POD_IP, NODE_NAME (mesma ideia)
```

- `name: portal`: é esse nome que se usa em `kubectl set image ... portal=techflow-portal:2.0.0`.
- `imagePullPolicy: IfNotPresent`: usa a imagem já carregada no Minikube (com `minikube image load`), sem buscar em registry.
- A porta tem nome (`http`) para ser referenciada nas probes e no Service.
- `envFrom`: injeta **todas** as chaves do ConfigMap e do Secret como variáveis.
- `env` com `fieldRef` é a **Downward API**: o Kubernetes informa ao contêiner o nome do Pod, o IP e o nó. É isso que permite ao portal mostrar "esta resposta veio do Pod X".

### Recursos

```yaml
          resources:
            requests: { cpu: 50m, memory: 64Mi }
            limits:   { cpu: 250m, memory: 128Mi }
```

- `requests`: o que o **Scheduler** reserva. 50m = 5% de um núcleo.
- `limits`: o teto. Acima do limite de CPU o contêiner é desacelerado (*throttling*); acima do limite de memória ele é encerrado (`OOMKilled`).
- O HPA opcional calcula o uso de CPU em relação ao `request`.

### Probes

```yaml
          readinessProbe:
            httpGet: { path: /readyz, port: http }
            initialDelaySeconds: 2
            periodSeconds: 2
            failureThreshold: 2
          livenessProbe:
            httpGet: { path: /healthz, port: http }
            initialDelaySeconds: 5
            periodSeconds: 5
            failureThreshold: 3
```

| Probe | Pergunta | Se falhar | Na demo |
|---|---|---|---|
| readiness | "Posso receber tráfego?" | Pod sai do Service (não é reiniciado) | A v3-bug responde 503 em `/readyz`, fica `0/1` e não recebe tráfego |
| liveness | "Estou vivo?" | O kubelet reinicia o contêiner | Protege contra travamentos |

### Endurecimento do contêiner

```yaml
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities: { drop: ["ALL"] }
```

O contêiner não pode ganhar privilégios, não pode escrever no próprio sistema de arquivos e não tem *capabilities* do Linux. É exigido pelo padrão `restricted`.

## 04-service.yaml

```yaml
kind: Service
spec:
  type: NodePort
  selector: { app: techflow-portal }
  ports:
    - { name: http, port: 80, targetPort: http, nodePort: 30080 }
```

- `selector`: o Service encaminha para **todo Pod pronto** com esse label, de qualquer versão. Por isso o rolling update funciona sem mexer no Service.
- `port: 80`: porta do Service dentro do cluster (`http://techflow-portal.techflow.svc.cluster.local`).
- `targetPort: http`: a porta 8080 do contêiner.
- `nodePort: 30080`: porta aberta no nó do Minikube; `minikube service` cria o acesso a partir do seu computador.

## opcional/ingress.yaml

Encaminha `http://techflow.local/` para o Service. Exige `minikube addons enable ingress`. O addon usa o **ingress-nginx**, aposentado em março de 2026: serve para estudo, mas em projetos novos a recomendação é a **Gateway API** (`Gateway` + `HTTPRoute`).

## opcional/hpa.yaml

`HorizontalPodAutoscaler` (API `autoscaling/v2`) que mantém o uso médio de CPU próximo de **50% do request**, entre 2 e 6 réplicas. Exige o addon `metrics-server`. Atenção: ao aplicar o HPA, ele passa a controlar o número de réplicas, e um `kubectl scale` manual será sobrescrito.

---

## Arquivos da aplicação

### app/Dockerfile

| Instrução | Função |
|---|---|
| `FROM node:22-alpine` | Imagem base pequena, com Node.js 22 |
| `ARG APP_VERSION` / `ARG APP_BROKEN` | Parâmetros do build: geram 1.0.0, 2.0.0 e 3.0.0-bug a partir do mesmo código |
| `ENV ...` | Grava a versão na imagem, o que a torna imutável |
| `COPY --chown=node:node` | Copia só o necessário, já com o dono correto |
| `USER node` | Executa sem root (UID 1000) |
| `EXPOSE 8080` / `CMD` | Documenta a porta e define o comando de início |

### app/server.js: comportamentos relevantes para o Kubernetes

- Lê ConfigMap, Secret e Downward API das variáveis de ambiente.
- Responde com `Connection: close`, então cada requisição abre uma nova conexão e o Service pode escolher outro Pod.
- Trata `SIGTERM`: ao ser removido (scale down, update), para de aceitar tráfego e encerra de forma limpa.
- Escreve logs em JSON na saída padrão: `kubectl logs -n techflow deploy/techflow-portal`.
