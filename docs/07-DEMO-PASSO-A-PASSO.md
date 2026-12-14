# Demo ao vivo: passo a passo dos comandos (Mac + Docker Desktop)

**Ambiente:** MacBook (Apple Silicon) com o **Kubernetes integrado do Docker Desktop** (cluster de 1 nó, v1.30). Ensaiado nesse Mac em 14/12/2026: as 5 demos funcionaram.
**Por que não o Minikube:** neste Mac o `minikube start` falha (o kubelet não chega ao nó, em qualquer versão). Os manifestos em `k8s/` são exatamente os mesmos; só muda a forma de abrir o portal.

**Regras de ouro**
- **Digite um comando por vez.** Não cole blocos inteiros: entre um comando e outro, olhe para o portal e explique.
- O portal fica em **http://localhost:30080** (não há `minikube service`).
- Nenhum comando `minikube` é usado. Pule os extras (HPA e Ingress), que dependem de addons do Minikube.
- Sempre rode os comandos dentro da pasta do projeto.

---

## 0. Preparação (antes da aula, ~10 min)

1. Abra o **Docker Desktop** e espere aparecer **Kubernetes running** (verde, no rodapé).
2. No Terminal:

```bash
cd ~/Desktop/techflow-kubernetes
```
```bash
kubectl config use-context docker-desktop
```
```bash
kubectl get nodes
```
Esperado: `docker-desktop   Ready`.

```bash
docker images | grep techflow-portal
```
Esperado: as tags `1.0.0`, `2.0.0` e `3.0.0-bug`. Se faltar alguma, construa de novo (leva segundos, está em cache):

```bash
docker build -t techflow-portal:1.0.0 --build-arg APP_VERSION=1.0.0 app/
docker build -t techflow-portal:2.0.0 --build-arg APP_VERSION=2.0.0 app/
docker build -t techflow-portal:3.0.0-bug --build-arg APP_VERSION=3.0.0-bug --build-arg APP_BROKEN=true app/
```

Começar do zero:
```bash
kubectl delete namespace techflow --ignore-not-found
```

3. Organize a tela:
   - **Aba 1 do Terminal** (comandos), fonte grande (**Cmd +**).
   - **Aba 2 do Terminal** (**Cmd+T**), também na pasta do projeto, com o acompanhamento ao vivo. Antes da Demo 1 ela mostra "No resources found"; tudo bem.
     ```bash
     kubectl get pods -n techflow -w
     ```
   - **Navegador** com a apresentação: https://renzovaz.github.io/techflow-kubernetes/apresentacao/ (aperte **F**).
4. Carregador ligado, **Não Perturbe** ativado, outras abas e apps fechados.

---

## Demo 1: implantação (slide 19)

```bash
kubectl apply -f k8s/
```
Esperado: 5 linhas `created` (namespace, configmap, secret, deployment, service).

```bash
kubectl rollout status deployment/techflow-portal -n techflow
```
Esperado: `successfully rolled out`.

```bash
kubectl get deploy,rs,pods,svc -n techflow
```
Mostre a hierarquia: o nome do Pod carrega o hash do ReplicaSet. O Service é `NodePort` na porta `30080`.

**Abra http://localhost:30080** numa nova aba do navegador. Esperado: portal **azul**, versão **1.0.0**, 1 Pod.

> Fala: "Não digo como fazer, digo o que quero. O ambiente inteiro está descrito em arquivos: isso resolve P1 e P5."

---

## Demo 2: escalabilidade e Service (slide 20)

```bash
kubectl scale deployment/techflow-portal --replicas=3 -n techflow
```
```bash
kubectl get pods -n techflow -o wide
```
Esperado: 3 Pods; dois novos passam de `ContainerCreating` para `Running` (veja a Aba 2).

```bash
kubectl get endpointslices -n techflow
```
Esperado: 3 endereços IP no Service.

**No portal:** o contador "Pods diferentes" sobe e a linha do tempo fica colorida (cada cor = um Pod respondendo).

> Fala: "Um comando e temos três réplicas. O Service distribui as requisições entre elas."

---

## Demo 3: ConfigMap e Secret (slide 21)

```bash
kubectl exec -n techflow deploy/techflow-portal -- printenv WELCOME_MESSAGE
```
Mostra a mensagem atual, que veio do ConfigMap.

```bash
kubectl patch configmap portal-config -n techflow --type merge -p '{"data":{"WELCOME_MESSAGE":"Mensagem alterada pelo ConfigMap, sem rebuild da imagem!"}}'
```
Esperado: `configmap/portal-config patched`.

```bash
kubectl rollout restart deployment/techflow-portal -n techflow
```
```bash
kubectl rollout status deployment/techflow-portal -n techflow
```
**No portal** (aguarde alguns segundos): o card "Configuração recebida" mostra a mensagem nova. O card "Segredos" mostra **configurado**, sem exibir o valor.

```bash
kubectl get secret portal-secret -n techflow -o jsonpath='{.data.API_TOKEN}' | base64 --decode; echo
```
Esperado: o token aparece em texto puro.

> Fala: "O Secret não é criptografado, é só base64. Em produção entram RBAC e criptografia em repouso."

---

## Demo 4: auto-healing (slide 22)

**Falha A: excluir um Pod**
```bash
kubectl get pods -n techflow
```
Copie **um nome real** da lista (ex.: `techflow-portal-69fd74b457-hv74g`) e use no comando:
```bash
kubectl delete pod COLE-O-NOME-AQUI -n techflow
```
```bash
kubectl get pods -n techflow
```
Esperado: um Pod **novo, com outro nome**, aparece em segundos (na Aba 2: `Terminating` e, ao mesmo tempo, `ContainerCreating` → `Running`).

**Falha B: derrubar o processo**
No portal, role até "Simular falha" e clique em **"Derrubar o Pod que responder"**. O portal mostra qual Pod caiu.
```bash
kubectl get pods -n techflow
```
Esperado: o Pod derrubado continua com o **mesmo nome**, mas `RESTARTS = 1`.

```bash
kubectl get events -n techflow --sort-by=.lastTimestamp | tail -8
```

> Fala: "A: o Pod sumiu e o ReplicaSet criou outro. B: o contêiner morreu e o kubelet o reiniciou no mesmo Pod."
> Se o contador "falhas" do portal subir para 1, explique: "uma requisição pegou o Pod no instante em que ele caiu; as seguintes já foram para os outros Pods."

---

## Demo 5: atualização e rollback (slide 23)

**Antes de começar:** no portal, clique em **"Zerar estatísticas"**, para o contador de falhas começar em zero.

**Parte 1: versão 2 (sem queda)**
```bash
kubectl set image deployment/techflow-portal portal=techflow-portal:2.0.0 -n techflow
```
```bash
kubectl annotate deployment/techflow-portal -n techflow kubernetes.io/change-cause="v2.0.0 - nova interface verde" --overwrite
```
```bash
kubectl rollout status deployment/techflow-portal -n techflow
```
**No portal:** a cor muda de azul para **verde** (v2.0.0), Pod a Pod, e o contador de falhas fica em **0**.

**Parte 2: versão 3 com defeito**
```bash
kubectl set image deployment/techflow-portal portal=techflow-portal:3.0.0-bug -n techflow
```
```bash
kubectl annotate deployment/techflow-portal -n techflow kubernetes.io/change-cause="v3.0.0-bug - versao com defeito" --overwrite
```
```bash
kubectl get pods -n techflow
```
Esperado: um Pod novo fica **0/1** (a readiness falha) e os 3 Pods da v2 continuam 1/1. **O portal continua verde.**

```bash
kubectl rollout status deployment/techflow-portal -n techflow
```
Esperado: espera ~60 s e termina com `error: ... exceeded its progress deadline`. **É o resultado esperado.** Enquanto espera, explique que o tráfego nunca foi para a v3.

**Parte 3: rollback**
```bash
kubectl rollout history deployment/techflow-portal -n techflow
```
Mostra as revisões com as anotações (a v2 é a revisão 3, a v3 é a 4).

```bash
kubectl rollout undo deployment/techflow-portal -n techflow
```
Pode aparecer um `Warning: ... previously managed with 'kubectl apply'`: é normal, ignore.

```bash
kubectl get pods -n techflow
```
Esperado: o Pod 0/1 desaparece e ficam 3 Pods da v2, **1/1 Running**. Depois do undo, a v2 volta como **revisão 5** no histórico.

> Fala: "Os usuários nem perceberam a versão com defeito. Com um comando, voltamos. O P4 deixou de existir."

---

## Encerramento (depois das perguntas)

```bash
kubectl delete namespace techflow
```
Na Aba 2, pare o acompanhamento com **Ctrl+C**.

---

## Se algo der errado

| Problema | O que fazer |
|---|---|
| `kubectl get nodes` não responde | Docker Desktop aberto? Espere "Kubernetes running" |
| `error: the path "k8s/" does not exist` | Você está fora da pasta: `cd ~/Desktop/techflow-kubernetes` |
| Pod com `ErrImageNeverPull` ou `ImagePullBackOff` | Rode os 3 `docker build` da preparação e repita o comando |
| Portal não abre | Confira o endereço **http://localhost:30080** e `kubectl get pods -n techflow` |
| `zsh: command not found: #` | Não digite comentários `#` no terminal |
| Mensagem do ConfigMap não mudou | Espere alguns segundos e olhe o portal de novo |
| Tudo trava | **Plano B:** volte aos slides 19 a 23 e abra as **"Saídas reais registradas"** (execução real anterior) |

## Se perguntarem sobre o ambiente

> "Nesta máquina usamos o Kubernetes integrado do Docker Desktop, um cluster de um nó como o Minikube. Os manifestos são exatamente os mesmos. Nos slides aparece a v1.37, que é a versão em que o projeto foi validado no Minikube; aqui o cluster é v1.30, e para estes recursos não há diferença."
