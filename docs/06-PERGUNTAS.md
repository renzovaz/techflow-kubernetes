# Possíveis perguntas do professor e respostas técnicas

As perguntas estão organizadas por tema. As respostas trazem primeiro uma frase curta para falar e, em seguida, o detalhe técnico caso o professor aprofunde.

---

## Conceitos

**1. Qual a diferença entre Docker e Kubernetes? O Kubernetes substitui o Docker?**
> Não substitui. O Docker constrói e executa contêineres em **uma** máquina. O Kubernetes orquestra contêineres em **várias** máquinas.
> Detalhe: desde a v1.24 (2022) o Kubernetes não usa o Docker Engine como runtime; ele usa o containerd ou o CRI-O, via CRI. As imagens geradas pelo Docker continuam compatíveis porque seguem o padrão OCI. No projeto, construímos com Docker e o Minikube executa com containerd 2.3.4.

**2. Por que não usar só Docker Compose?**
> O Compose descreve vários contêineres em **um host**. Ele não distribui entre máquinas, não reagenda Pods quando um nó cai e não faz rolling update com rollback controlado. Para a TechFlow, com 3 servidores e necessidade de alta disponibilidade, ele não resolveria P2, P3 e P4.

**3. O que é um Pod e por que não executar contêineres diretamente?**
> O Pod é a menor unidade do Kubernetes: um ou mais contêineres com o mesmo IP e os mesmos volumes, sempre no mesmo nó. Ele permite padrões como o *sidecar* (por exemplo, um agente de logs ao lado da aplicação). Na prática, quase sempre há um contêiner por Pod.

**4. Por que não criar Pods diretamente, sem Deployment?**
> Um Pod criado sozinho não é recriado se for excluído ou se o nó cair. O Deployment, via ReplicaSet, garante a quantidade e permite atualização e rollback.

**5. Qual a diferença entre Deployment e ReplicaSet?**
> O ReplicaSet só mantém N cópias de **um** template. O Deployment gerencia **vários** ReplicaSets, um por versão, e controla a transição entre eles. Isso apareceu na demo: depois do update, `kubectl get rs` mostrava o ReplicaSet antigo com 0 réplicas, guardado para o rollback.

**6. O que significa "declarativo"?**
> Descrevemos o resultado ("3 réplicas da v2"), e não os passos. Controladores comparam continuamente o estado desejado com o atual e corrigem a diferença. Se eu excluo um Pod, eu não mudei o estado desejado; por isso, ele volta.

---

## Arquitetura

**7. O que acontece se o Control Plane cair?**
> Os Pods que já estão rodando **continuam funcionando**, porque o kubelet e o kube-proxy mantêm a configuração local. O que para é a capacidade de mudar ou corrigir: sem o API Server, não há escalonamento nem recriação de Pods. Por isso, em produção, o Control Plane roda com 3 ou mais nós; nos serviços gerenciados (EKS, AKS, GKE), o provedor cuida disso.

**8. Por que o etcd precisa de número ímpar de membros?**
> Ele usa o algoritmo de consenso **Raft**, que exige maioria (quórum). Com 3 membros, tolera 1 falha; com 5, tolera 2. Um número par não aumenta a tolerância: 4 membros também toleram só 1.

**9. O Scheduler inicia os contêineres?**
> Não. Ele apenas decide o nó e grava essa decisão (*binding*) no API Server. Quem inicia é o kubelet do nó escolhido, pedindo ao runtime.

**10. Como o Service sabe para quais Pods enviar tráfego?**
> Pelo `selector` (`app: techflow-portal`). O controlador de EndpointSlice mantém a lista dos IPs dos Pods **prontos** (readiness OK), e o kube-proxy programa as regras de rede de cada nó. Por isso a v3-bug não recebeu tráfego: ela nunca passou na readiness.

---

## Demonstração

**11. Isso que vimos foi real ou simulado?**
> As operações dos slides 19 a 23 foram executadas em um cluster Minikube real, com Kubernetes v1.37. As animações marcadas como "Simulação visual" são didáticas e rodam só no navegador. As saídas registradas nos slides foram obtidas em uma execução real em 18/11/2026.

**12. Por que o portal alterna entre Pods a cada requisição?**
> Porque o servidor responde com `Connection: close`, então cada requisição abre uma conexão nova e o kube-proxy escolhe um Pod para cada uma. O balanceamento do Service é por **conexão**, e não por requisição HTTP. Se a conexão fosse reutilizada (*keep-alive*), várias requisições iriam para o mesmo Pod. É também por isso que `kubectl port-forward` sempre mostra o mesmo Pod: ele se conecta a um único Pod.

**13. Qual a diferença entre excluir o Pod e clicar em "Derrubar"?**
> Ao excluir, o **Pod** deixa de existir, e o ReplicaSet cria outro, com outro nome. Ao derrubar, morre o **processo do contêiner**; o Pod continua, e o kubelet reinicia o contêiner dentro dele (RESTARTS +1). Se o contêiner cair repetidamente, o Kubernetes aplica espera exponencial entre reinícios (`CrashLoopBackOff`).

**14. Como vocês garantem que não houve indisponibilidade no update?**
> Três fatores: `maxUnavailable: 0` (nunca remove um Pod antigo antes de o novo estar pronto), a readinessProbe (o Pod novo só recebe tráfego quando responde em `/readyz`) e o tratamento de `SIGTERM` (o Pod antigo encerra de forma limpa). No teste, fizemos 200 requisições durante o update, com 0 falhas (na revalidação, 389 requisições, também com 0 falhas). É uma medição de laboratório, com carga leve e um nó, e não uma garantia: em produção, costuma-se acrescentar um `preStop` com alguns segundos de espera, para o Pod sair do balanceamento antes de parar de aceitar conexões.

**15. Por que a versão 3 não derrubou o sistema?**
> O Pod v3 ficou `0/1`, porque a readiness falhava. Com `maxUnavailable: 0`, o Kubernetes não remove nenhum Pod v2 enquanto o novo não estiver pronto. Após `progressDeadlineSeconds: 60`, o rollout foi marcado como falho. O rollback descartou o Pod v3.

**16. O rollback é automático?**
> Não, no Kubernetes puro: ele **para** o rollout e sinaliza a falha, mas o `rollout undo` é manual. Rollback automático por métricas existe em ferramentas como Argo Rollouts e Flagger (canary com análise).

**17. Por que, ao mudar o ConfigMap, foi preciso fazer `rollout restart`?**
> Variáveis de ambiente são lidas quando o processo inicia. Se o ConfigMap fosse montado como **volume** (arquivo), o kubelet atualizaria o arquivo em até cerca de 1 minuto, mas a aplicação precisaria reler o arquivo. O `rollout restart` recria os Pods de forma gradual, também sem indisponibilidade.

**18. Por que Minikube, e não um cluster de verdade?**
> O Minikube **é** um cluster Kubernetes de verdade (mesmo API Server, etcd, Scheduler e kubelet), só que de um nó. Os manifests funcionam sem mudanças em EKS, AKS ou GKE; mudariam apenas a origem da imagem (um registry) e o tipo de Service (LoadBalancer ou Ingress/Gateway). A limitação é que, com um nó, não dá para demonstrar a falha de um nó inteiro.

---

## Segurança

**19. Secret é seguro?**
> Por padrão, não muito: é só base64, como mostramos. Para ser seguro é preciso: (1) criptografia em repouso no etcd, de preferência com KMS; (2) RBAC restringindo `get`, `list` e `watch` de Secrets; (3) não versionar no Git, usando cofres como Vault ou External Secrets; (4) rotação periódica.

**20. O que o rótulo `restricted` no namespace faz?**
> Ativa o Pod Security Admission no nível mais rígido. O API Server recusa Pods que rodem como root, permitam escalonamento de privilégio, não definam seccomp ou mantenham *capabilities*. Nosso Deployment cumpre todos esses requisitos, e por isso foi aceito.

**21. O que é RBAC e como seria aplicado na TechFlow?**
> Controle de acesso baseado em papéis: `Role` define permissões (verbos sobre recursos) e `RoleBinding` as atribui a usuários ou ServiceAccounts. Exemplo: a pipeline de CI teria permissão apenas para `get`/`patch` em Deployments do namespace `techflow`, e nunca `cluster-admin`.

**22. E a comunicação entre serviços: qualquer Pod fala com qualquer Pod?**
> Por padrão, sim. **NetworkPolicies** funcionam como firewall entre Pods. A prática recomendada é negar tudo e liberar apenas o necessário. Elas exigem um plugin de rede compatível, como Calico ou Cilium.

---

## Mercado e decisões

**23. Kubernetes vale a pena para qualquer empresa?**
> Não. Para uma aplicação pequena, com tráfego estável, um PaaS ou uma VM simples pode ser mais barato. O Kubernetes se justifica quando há várias aplicações ou serviços, variação de demanda e necessidade de deploys frequentes, que é o caso da TechFlow. A pesquisa da CNCF aponta a mudança cultural como o maior desafio (47%), à frente da complexidade técnica.

**24. Quais seriam os custos para a TechFlow?**
> Capacitação ou contratação, a taxa do Control Plane gerenciado, os nós, os balanceadores, a observabilidade e o tempo da equipe para atualizar o cluster. Cada versão do Kubernetes tem cerca de 14 meses de suporte, então atualizações são periódicas e obrigatórias.

**25. O que mudou recentemente que vale mencionar?**
> A aposentadoria do controlador **Ingress NGINX** (março de 2026): a recomendação para novos projetos é a **Gateway API**. Também saiu o **Kubernetes v1.37** (agosto de 2026), versão usada no laboratório.

**26. Qual a relação com a disciplina de Integração?**
> O Kubernetes integra serviços (Service e DNS interno), aplicação e infraestrutura (YAML como contrato), configuração e código (ConfigMap e Secret) e Dev com Ops (CI/CD e GitOps sobre os mesmos arquivos). Na pipeline, o CI só gera a imagem e atualiza o YAML; o cluster faz o resto.

**27. Como isso entraria numa pipeline de CI/CD?**
> Commit → CI (testes, `docker build`, scan com Trivy, push para o registry) → atualização da tag no YAML → CD com `kubectl apply` ou Argo CD (GitOps) → rolling update no cluster → métricas confirmam. Em caso de problema, o rollback é feito revertendo o commit.

**28. E se o professor pedir para escalar para 50 réplicas?**
> Funciona até o limite de recursos do nó: cada Pod reserva 50m de CPU e 64 Mi de memória. Com 2 CPUs, parte dos Pods ficaria `Pending`, por falta de capacidade, o que é uma boa oportunidade para mostrar o Scheduler respeitando os `requests`. Em nuvem, o Cluster Autoscaler adicionaria nós. **Recomendação:** não fazer ao vivo além de ~10 réplicas.
