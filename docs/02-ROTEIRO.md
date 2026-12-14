# Roteiro de apresentação (fala por slide)

**Duração sugerida:** 30 a 35 minutos de apresentação (incluindo ~13 de demonstração), mais perguntas.
**Atalhos:** ← → navegam · **F** tela cheia · **O** visão geral para pular slides.
As falas são uma sugestão em linguagem natural. Não leia; use como apoio.

---

## Ato 1: o problema (≈ 5 min)

### 1. Capa
> "Boa noite, pessoal. O nosso trabalho é sobre Kubernetes e os fundamentos da orquestração de contêineres. Em vez de só explicar o que é a ferramenta, a gente montou um estudo de caso: uma empresa fictícia, a TechFlow Solutions, que tem problemas reais de infraestrutura. Ao longo da apresentação, vamos mostrar como o Kubernetes resolve cada um deles e, no final, demonstrar tudo funcionando ao vivo em um cluster de verdade."

### 2. Roteiro
> "A apresentação está dividida em quatro atos: o problema, os fundamentos, a solução e a prova. Um detalhe importante: nos slides aparecem três etiquetas. Verde é execução real no cluster; roxo é simulação visual, uma animação feita para explicar o conceito; e laranja marca o que é fictício, como os dados da empresa. A gente fez questão de separar isso para ninguém confundir animação com resultado real."

### 3. TechFlow Solutions
> "A TechFlow é uma empresa de software com cerca de 80 pessoas. O produto é o TechFlow Portal, que os clientes usam para acompanhar pedidos e chamados. Ela já fez metade do caminho: a aplicação já está em contêineres Docker. Só que esses contêineres são iniciados na mão, com `docker run`, em três servidores. Reparem no diagrama: cada servidor tem um `.env` diferente, um contêiner está parado e o deploy é feito por SSH."

### 4. O problema
> "Daí surgem seis problemas, que vamos chamar de P1 a P6. Ninguém controla direito quantos contêineres existem. Quando um cai, só volta quando alguém percebe. No fechamento do mês, aumentar a capacidade leva horas. O deploy é manual e não tem rollback. Cada servidor tem uma configuração. E tudo isso deixa a disponibilidade frágil. Guardem esses códigos: cada recurso do Kubernetes vai ser ligado a um deles."

### 5. Por que uma solução
> "O ponto central é este: o Docker resolveu o empacotamento, mas alguém ainda precisa decidir onde rodar, reiniciar o que caiu, escalar e atualizar. Hoje, quem faz isso na TechFlow são pessoas."
>
> **[Clicar em "Provocar falha"]** "Esta é uma simulação. Do lado esquerdo, sem orquestração, o contêiner fica vermelho até alguém agir. Do lado direito, o Kubernetes detecta e recria sozinho." **[Clicar em "Chamar o operador"]** "Na esquerda, só volta quando um humano entra no servidor."

---

## Ato 2: os fundamentos (≈ 10 min)

### 6. O que é Kubernetes
> "A definição oficial fala em uma plataforma para gerenciar cargas de trabalho em contêineres, com configuração declarativa e automação. O nome vem do grego 'timoneiro', e K8s é só uma abreviação: K, oito letras, s. Ele nasceu no Google em 2014, inspirado num sistema interno chamado Borg, e hoje é mantido pela CNCF. Segundo a pesquisa da CNCF publicada em janeiro de 2026, 82% de quem usa contêineres roda Kubernetes em produção."
>
> "Mas o conceito mais importante é este laço: o Kubernetes observa o estado atual, compara com o estado desejado e age para corrigir a diferença. A gente não dá ordens; a gente descreve o resultado, por exemplo 'quero três cópias da versão 1.0'. Esse único princípio explica tudo o que vamos ver."

### 7. Orquestração de contêineres
> "Orquestrar é automatizar o ciclo de vida dos contêineres num conjunto de máquinas: decidir onde cada um roda, recuperar falhas, escalar, balancear o tráfego, atualizar e injetar configuração. Reparem que cada tarefa já está marcada com um dos problemas da TechFlow. Com três contêineres, `docker run` resolve; com dezenas de serviços e servidores, não dá mais."

### 8. Docker vs Kubernetes
> "Uma confusão comum é achar que Kubernetes substitui o Docker. Eles atuam em camadas diferentes: o Docker constrói a imagem, e o Kubernetes executa essa imagem em um cluster. Na tabela fica claro: o Docker trabalha em um host, o Kubernetes em vários; o Docker escala repetindo comando, o Kubernetes escala declarando `replicas: 3`. Uma curiosidade: desde 2022 o Kubernetes nem usa o Docker para rodar contêineres, e sim o containerd. Mas a imagem que a gente gera com Docker funciona normalmente, porque segue o padrão OCI."

### 9. Arquitetura geral
> "O cluster tem duas partes: o Control Plane, que é o cérebro, e os Worker Nodes, que executam as aplicações."
>
> **[Clicar em "Simular kubectl apply"]** "Vamos seguir o caminho de um deploy. Um: o kubectl envia o YAML ao API Server, que grava no etcd. Dois: o Controller Manager percebe e cria os Pods. Três: o Scheduler escolhe em qual nó cada Pod vai rodar. Quatro: o kubelet daquele nó manda o runtime iniciar o contêiner. Cinco: o kubelet devolve o status, e o kube-proxy passa a encaminhar o tráfego." *(É possível clicar em qualquer componente para ver a descrição.)*

### 10. Control Plane
> "Detalhando o cérebro: o API Server é a única porta de entrada; tudo passa por ele, inclusive a autorização. O etcd é o banco onde fica todo o estado do cluster. O Scheduler só decide onde o Pod vai rodar; ele não inicia nada. E o Controller Manager roda os controladores, cada um responsável por corrigir uma diferença. A regra de ouro: os componentes não se coordenam entre si. Todos leem e escrevem no API Server, que é o único a acessar o etcd. Isso torna o sistema muito resiliente."

### 11. Worker Nodes, Pods e Containers
> "Nos nós, o kubelet é o agente que cria contêineres e verifica a saúde deles; o kube-proxy cuida da rede dos Services; e o containerd executa de fato. O Pod é a menor unidade do Kubernetes: um ou mais contêineres com o mesmo IP. Este diagrama é o Pod real do nosso projeto: imagem `techflow-portal`, porta 8080, usuário sem privilégio, limites de CPU e memória e duas probes. E o ponto mais importante: Pods são descartáveis. Quando falham, não são consertados; são substituídos."

### 12. Deployments e ReplicaSets
> "Então quem recria os Pods? O Deployment descreve a aplicação e guarda o histórico das versões. Ele cria um ReplicaSet, cujo trabalho é manter sempre N Pods."
>
> **[Clicar em "+ réplica" algumas vezes]** "Na simulação, ao aumentar as réplicas, o ReplicaSet percebe a diferença e cria Pods. Ao diminuir, ele remove. O Deployment responde aos problemas P1 e P4, e o ReplicaSet, aos problemas P2 e P3."

### 13. Services e Ingress
> "Se os Pods mudam de nome e IP o tempo todo, como o usuário acessa? Pelo Service: um endereço fixo que distribui as requisições entre os Pods prontos. No laboratório usamos o tipo NodePort, na porta 30080."
>
> **[Clicar em "Enviar tráfego" e depois em "Derrubar um Pod"]** "Vejam que as requisições se espalham, e quando um Pod cai ele simplesmente sai do balanceamento."
>
> "Para expor por domínio existe o Ingress. Uma atualização importante de 2026: o controlador Ingress NGINX, o mais usado, foi aposentado pela comunidade em março. A recomendação agora é a Gateway API."

### 14. ConfigMaps e Secrets
> "O problema P5 era a configuração espalhada. O ConfigMap guarda configuração comum e o Secret guarda dados sensíveis, ambos fora da imagem. O Deployment injeta os dois como variáveis de ambiente. Resultado: a mesma imagem vai para homologação e produção; só muda a configuração. Mas atenção: por padrão, o Secret é só base64, que é codificação e não criptografia. Vamos provar isso na demonstração."

### 15. Escalabilidade, auto-healing e HA
> "A tabela resume quem percebe cada tipo de falha: o kubelet reinicia contêineres, as probes tiram do ar quem não está saudável e o ReplicaSet recria Pods."
>
> **[Clicar em um Pod]** "Excluí um Pod na simulação, e o ReplicaSet já criou outro. Escalar, aqui, é horizontal, ou seja, mais Pods, e pode ser automático com o HPA. Alta disponibilidade é ter réplicas em nós e zonas diferentes."

---

## Ato 3: a solução (≈ 4 min)

### 16. Arquitetura proposta
> "Juntando tudo, esta é a arquitetura proposta para a TechFlow: o usuário entra pelo Ingress, passa pelo Service e chega aos Pods do Deployment, com HPA, ConfigMap e Secret. Do lado direito, cada problema tem um recurso responsável. Em produção seria um cluster gerenciado na nuvem com vários nós; no laboratório, a mesma arquitetura roda num Minikube."
>
> *(Na demo no Mac: "no laboratório, a mesma arquitetura roda num cluster local de um nó; hoje, o Kubernetes do Docker Desktop.")*

### 17. Tecnologias
> "As ferramentas são todas reais: Docker para construir a imagem, Minikube como cluster local, kubectl para administrar e Node.js para a aplicação. Escolhemos Node sem nenhuma dependência externa justamente para manter a imagem pequena e o foco no Kubernetes. Testamos tudo em 18 de novembro, no Kubernetes 1.37."

### 18. A aplicação
> "O TechFlow Portal foi feito para mostrar o que o cluster está fazendo. Cada requisição exibe qual Pod respondeu, a versão e a configuração recebida. Há uma rota para as probes e uma rota que derruba o processo de propósito. A versão 1 é azul, a 2 é verde e a 3 tem um defeito proposital. Esta tela é uma captura real, com três Pods respondendo."

---

## Ato 4: a prova (≈ 15 min)

> **Transição:** "Agora vamos sair dos slides e ir para o terminal." *(No Mac com Docker Desktop, siga o `07-DEMO-PASSO-A-PASSO.md`; com Minikube, o `04-GUIA-DEMONSTRACAO.md`. Volte ao slide correspondente para fechar cada demo.)*

### 19. Demo 1: implantação
> "Primeiro, o `kubectl apply` com os cinco arquivos. Reparem: não digo como fazer, digo o que quero. Aqui está a hierarquia: Deployment, ReplicaSet e Pod, e o nome do Pod carrega o hash do ReplicaSet. Abrindo o portal: versão 1, azul, um Pod. Isso resolve P1 e P5: o ambiente inteiro está descrito em arquivos."

### 20. Demo 2: escalabilidade
> "A empresa chegou ao fechamento do mês. Um comando: `scale` para 3 réplicas. No segundo terminal os Pods aparecem, e no portal o contador de Pods diferentes sobe para 3. Cada cor na linha do tempo é um Pod diferente respondendo. Esse é o Service balanceando. Antes, na TechFlow, isso levava horas."

### 21. Demo 3: ConfigMap e Secret
> "Agora vou mudar a mensagem do portal sem tocar na imagem. Alterei o ConfigMap e pedi um restart gradual. Pronto, mensagem nova. E aqui está o Secret: o portal mostra que ele existe, mas não mostra o valor. Só que o comando seguinte mostra que ele está apenas em base64; qualquer um com permissão de leitura consegue decodificar. Por isso, em produção, entram RBAC e criptografia."

### 22. Demo 4: auto-healing
> "Vou excluir um Pod de propósito. Vejam o terminal: ele termina e um novo já está sendo criado, com outro nome. Agora, pelo botão do portal, vou matar o processo de outro Pod. Esse Pod continua existindo, mas o contêiner foi reiniciado: RESTARTS virou 1. Em nenhum momento o portal parou de responder. Isso é o P2 resolvido: a falha das três da manhã sem ninguém de plantão."

### 23. Demo 5: atualização e rollback
> "Hora de lançar a versão 2. O Kubernetes troca um Pod de cada vez e só remove o antigo quando o novo está pronto. Vejam o portal mudando de azul para verde, com o contador de falhas em zero. No teste que fizemos, foram 200 requisições durante a atualização, sem nenhuma falha."
>
> "Agora o pior cenário: alguém publica a versão 3, com defeito. O Pod novo nunca fica pronto, porque a readiness falha, e por isso não recebe tráfego. O portal continua verde. Os usuários nem perceberam. Para resolver, olhamos o histórico e fazemos um `rollout undo`. Pronto: o P4, deploy manual e sem volta, deixou de existir."
>
> *(Se sobrar tempo, mostre a simulação do slide para recapitular a sequência.)*

### 24. Segurança
> "Sobre segurança, o projeto já aplica algumas práticas: o namespace exige o padrão `restricted`, então o cluster recusa contêiner rodando como root; o contêiner tem sistema de arquivos somente leitura; e não montamos credenciais da API sem necessidade. Para produção na TechFlow, faltariam criptografia dos Secrets, RBAC por equipe, scan de imagens, Network Policies e, principalmente, manter o cluster atualizado."

### 25. Resultados
> "Separamos o que foi comprovado do que é esperado. Comprovado no laboratório: escala, recuperação, atualização sem falhas e rollback. São medições num notebook, e não números de produção. Para a TechFlow, as metas seriam deploys diários, recuperação em segundos e capacidade automática no fechamento. Mas há custos: capacitação, mudança cultural e operação do cluster."

### 26. Relação com Integração
> "E por que isso é um tema de Integração? Porque o Kubernetes integra tudo: serviço com serviço, pelo DNS interno; aplicação com infraestrutura, pelo YAML; configuração com código; e principalmente desenvolvimento com operação. Neste fluxo de CI/CD, a pipeline só gera a imagem e atualiza o YAML, e o cluster faz o resto."

### 27. Considerações finais
> "Para fechar: um único princípio, estado desejado mais reconciliação, explica escala, recuperação e atualização. Os seis problemas da TechFlow têm resposta nativa no Kubernetes, e demonstramos cada uma num cluster real. Mas não é gratuito, e para sistemas pequenos pode ser exagero. A frase que resume: o Docker empacota, e o Kubernetes garante que o pacote continue funcionando. Obrigado; estamos abertos a perguntas."

### 28. Referências
*(Deixe na tela durante as perguntas.)*
