# Guia da demonstração ao vivo

Este é o passo a passo para executar a demonstração prática durante a apresentação (slides 19 a 23).
Todos os comandos abaixo foram executados e validados em 18/11/2026 e de novo, na sequência completa, em 13/12/2026, com Minikube v1.39.0, Kubernetes v1.37.0 e Docker 29.

> Sempre execute os comandos a partir da pasta `techflow-k8s/`. No Windows, use PowerShell. Os comandos `kubectl` são os mesmos, com três exceções indicadas abaixo: o `patch` com JSON (Demo 3), o `tail` e o `base64 -d`.

> **Digite os comandos um a um.** O botão "copiar" dos slides copia o bloco inteiro. Colado de uma vez, ele executaria tudo em sequência, inclusive `minikube service` e `-w`, que não terminam, e a v2, a v3 e o rollback seguidos na Demo 5.

---

## 0. Preparação (antes da aula, cerca de 15 minutos)

```bash
minikube start --driver=docker --cpus=2 --memory=4096
./scripts/build-images.sh                 # Windows: .\scripts\build-images.ps1
kubectl delete namespace techflow --ignore-not-found   # começar do zero
```

**Checklist**
- [ ] `kubectl get nodes` mostra `minikube   Ready`.
- [ ] `minikube image ls` lista as tags `techflow-portal:1.0.0`, `2.0.0` e `3.0.0-bug`.
- [ ] Fonte do terminal aumentada (Ctrl + "+"), para que a turma consiga ler.
- [ ] **Três janelas abertas**:
    - **Terminal 1**: comandos.
    - **Terminal 2**: `kubectl get pods -n techflow -w` (acompanhamento ao vivo).
    - **Navegador**: apresentação; depois, o portal.
- [ ] Notebook ligado na tomada e notificações desativadas.

**Plano B:** se o cluster falhar durante a aula, cada slide de demonstração tem a **saída real registrada** (botão "Saída real registrada"), e o diretório `apresentacao/img/` tem capturas reais do portal. Explique que são registros de uma execução anterior, e não algo ao vivo.

---

## Demo 1: implantação (slide 19)

| | |
|---|---|
| **Objetivo** | Mostrar a aplicação em contêiner sendo implantada no Kubernetes |
| **Recursos** | Namespace, ConfigMap, Secret, Deployment, ReplicaSet, Pod, Service |
| **Problemas** | P1 (controle dos contêineres), P5 (padronização) |

```bash
# (opcional: mostrar o build; as imagens já foram construídas na preparação)
docker build -t techflow-portal:1.0.0 --build-arg APP_VERSION=1.0.0 app/
minikube image load techflow-portal:1.0.0

kubectl apply -f k8s/
kubectl rollout status deployment/techflow-portal -n techflow
kubectl get deploy,rs,pods,svc -n techflow
```

**Fale enquanto executa:** "O `apply` envia cinco arquivos ao API Server. Não dizemos *como* fazer, dizemos *o que* queremos."

**Aponte na tela:**
- Os três níveis: o Deployment `1/1`, o ReplicaSet `techflow-portal-5b4c6d956` e o Pod `techflow-portal-5b4c6d956-xxxxx`. O hash do ReplicaSet está no nome do Pod.
- Service `NodePort` com `80:30080/TCP`.

Em seguida, no **Terminal 3** (que deve ficar aberto até o fim):

```bash
minikube service techflow-portal -n techflow
```

**Resultado esperado:** o portal abre em **azul** (v1.0.0) e mostra 1 Pod.

---

## Demo 2: escalabilidade e Service (slide 20)

| | |
|---|---|
| **Objetivo** | Aumentar de 1 para 3 réplicas e mostrar o balanceamento |
| **Recursos** | ReplicaSet, Scheduler, Service, EndpointSlice |
| **Problemas** | P3 (capacidade), P6 (disponibilidade) |

```bash
kubectl scale deployment/techflow-portal --replicas=3 -n techflow
kubectl get pods -n techflow -o wide
kubectl get endpointslices -n techflow
```

**Aponte:**
- No Terminal 2, aparecem dois Pods novos: `Pending` → `ContainerCreating` → `Running`.
- No portal, clique em **"Zerar estatísticas"**. O contador "Pods diferentes" vai para 3, e a linha do tempo alterna cores.
- O EndpointSlice lista os 3 IPs que o Service está balanceando.

**Se o portal mostrar sempre o mesmo Pod:** confirme que o acesso é pela URL do `minikube service`, e não por `port-forward`.

---

## Demo 3: ConfigMap e Secret (slide 21)

| | |
|---|---|
| **Objetivo** | Configuração separada da imagem; dado sensível não exposto |
| **Recursos** | ConfigMap, Secret, `envFrom`, `rollout restart` |
| **Problema** | P5 (ambientes diferentes, senhas dispersas) |

```bash
# 1. Mostrar o que o Pod recebeu
kubectl exec -n techflow deploy/techflow-portal -- printenv WELCOME_MESSAGE

# 2. Alterar a configuração
kubectl patch configmap portal-config -n techflow --type merge \
  -p '{"data":{"WELCOME_MESSAGE":"Mensagem alterada pelo ConfigMap, sem rebuild da imagem!"}}'

# 3. Variáveis de ambiente são lidas na inicialização: recriar os Pods de forma gradual
kubectl rollout restart deployment/techflow-portal -n techflow
kubectl rollout status deployment/techflow-portal -n techflow

# 4. O Secret é só base64
kubectl get secret portal-secret -n techflow -o jsonpath='{.data.API_TOKEN}'
```

**No Windows (PowerShell), não use o `patch` com JSON:** as aspas mudam de comportamento entre o PowerShell 5.1 e o 7. O caminho seguro é editar a linha `WELCOME_MESSAGE` em `k8s/01-configmap.yaml` e executar:

```powershell
kubectl apply -f k8s/01-configmap.yaml
```

No comando 4, o `base64 -d` não existe no PowerShell. Para decodificar, use `[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('COLE-O-TEXTO'))`.

**Resultado esperado:** em poucos segundos, a nova mensagem aparece no portal, com a mesma imagem. Logo após o `rollout status`, uma ou outra resposta ainda pode vir de um Pod antigo, que está sendo encerrado. O card "Segredos" mostra **configurado**, mas o valor nunca é exibido.
**Ponto de discussão:** o comando 4 mostra uma string em base64, que qualquer pessoa reverte com `base64 -d`. Por isso, em produção, são necessários RBAC e criptografia em repouso.

> **Não aplique o `k8s/01-configmap.yaml` original depois** se quiser manter a mensagem alterada até o fim da aula.

---

## Demo 4: auto-healing (slide 22)

| | |
|---|---|
| **Objetivo** | Mostrar a recuperação automática após falhas |
| **Recursos** | ReplicaSet controller, kubelet, probes |
| **Problemas** | P2 (falha vira indisponibilidade), P6 |

**Falha A: excluir um Pod**

```bash
kubectl get pods -n techflow
kubectl delete pod <copie-um-nome> -n techflow
```

No Terminal 2, aparece `Terminating` e, quase ao mesmo tempo, um Pod novo `ContainerCreating` → `Running`.

**Falha B: derrubar o processo.** No portal, clique em **"Derrubar o Pod que responder"**. O portal informa qual Pod caiu.

```bash
kubectl get pods -n techflow          # RESTARTS = 1 no Pod derrubado
kubectl get events -n techflow --sort-by=.lastTimestamp | tail -8   # PowerShell: | Select-Object -Last 8
```

**Explique a diferença:**
- **A**: o *Pod* deixou de existir. O ReplicaSet percebe que há 2 de 3 e cria um Pod **novo** (outro nome).
- **B**: o *contêiner* morreu dentro de um Pod que continua existindo. O kubelet o **reinicia** no mesmo Pod (mesmo nome, RESTARTS +1).
- Em ambos os casos, os outros Pods continuam respondendo no portal.

---

## Demo 5: atualização e rollback (slide 23)

| | |
|---|---|
| **Objetivo** | Atualizar sem indisponibilidade; conter e reverter uma versão defeituosa |
| **Recursos** | Rolling update, readinessProbe, `rollout history` e `rollout undo` |
| **Problemas** | P4 (deploy manual), P6 |

**5.1 Atualizar v1 → v2.** Deixe o portal aberto e visível.

```bash
kubectl set image deployment/techflow-portal portal=techflow-portal:2.0.0 -n techflow
kubectl annotate deployment/techflow-portal -n techflow kubernetes.io/change-cause="v2.0.0 - nova interface verde" --overwrite
kubectl rollout status deployment/techflow-portal -n techflow
```

**Aponte:** no Terminal 2, os Pods são trocados **um por vez**. No portal, a cor muda de azul para verde e o contador de **falhas permanece 0**. Na validação, foram 200 requisições durante o update, com 0 falhas.

**5.2 Publicar uma versão com defeito**

```bash
kubectl set image deployment/techflow-portal portal=techflow-portal:3.0.0-bug -n techflow
kubectl annotate deployment/techflow-portal -n techflow kubernetes.io/change-cause="v3.0.0-bug - versao com defeito" --overwrite
kubectl get pods -n techflow
kubectl rollout status deployment/techflow-portal -n techflow   # aguarda ~60 s e falha
```

**Aponte:** surge um Pod novo `0/1 Running` que nunca fica pronto, porque a readiness falha. Os 3 Pods v2 continuam atendendo e o portal **segue verde**. Após 60 s, `kubectl rollout status` informa `exceeded its progress deadline`.

**5.3 Rollback**

```bash
kubectl rollout history deployment/techflow-portal -n techflow
kubectl rollout undo deployment/techflow-portal -n techflow
kubectl get pods -n techflow
```

**Resultado esperado:** o Pod defeituoso é removido, e a v2 volta como uma **nova revisão**. Seguindo este guia, o histórico fica `1` v1, `2` v1 (criada pelo `rollout restart` da Demo 3), `3` v2 e `4` v3. Depois do undo, a v2 reaparece como revisão `5`, e a `3` some da lista. A saída registrada no slide 23 veio de uma execução sem a Demo 3 e por isso mostra só 1, 2 e 3. Validado em 13/12/2026.
O aviso `previously managed with 'kubectl apply'` é normal. Explique que, em um fluxo GitOps, o rollback seria feito revertendo o commit do YAML.

---

## Extras opcionais (se houver tempo)

**HPA (escala automática)**

```bash
minikube addons enable metrics-server
kubectl apply -f k8s/opcional/hpa.yaml
kubectl get hpa -n techflow -w        # aguarde ~1 min até aparecer "cpu: 2%/50%"
```

Com carga baixa, o HPA reduz para o mínimo de 2 réplicas. Gerar carga suficiente para escalar exige uma ferramenta como `hey` ou `k6`. Não é necessário para a apresentação.

**Ingress**

```bash
minikube addons enable ingress
kubectl apply -f k8s/opcional/ingress.yaml
kubectl get ingress -n techflow      # aguarde o campo ADDRESS
```

Para acessar `http://techflow.local` no Windows com o driver Docker:
1. Execute `minikube tunnel` em um terminal como administrador.
2. Adicione `127.0.0.1 techflow.local` ao arquivo `C:\Windows\System32\drivers\etc\hosts`.

Validado no laboratório: o addon instalou o controlador `ingress-nginx` v1.15.1, e a rota respondeu corretamente. Lembre a turma de que esse controlador foi aposentado pela comunidade em março de 2026.

---

## Encerramento

```bash
kubectl delete namespace techflow
minikube stop
```

## Tempo estimado

| Bloco | Tempo |
|---|---|
| Demo 1 | 3 min |
| Demo 2 | 2 min |
| Demo 3 | 2 min |
| Demo 4 | 2 min |
| Demo 5 | 4 min |
| **Total** | **≈ 13 min** (mais folga para perguntas) |
