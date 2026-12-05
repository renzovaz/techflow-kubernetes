# Entrega dos materiais produzidos

**Seminário:** Kubernetes: Fundamentos de Orquestração de Contêineres, com o estudo de caso da TechFlow Solutions (empresa fictícia)

**Disciplina:** Integração · Engenharia de Software

**Integrantes:** \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_

---

## Links principais

| Material | Link |
|---|---|
| **Repositório completo (GitHub)** | <https://github.com/renzovaz/techflow-kubernetes> |
| **Apresentação interativa (abre no navegador)** | <https://renzovaz.github.io/techflow-kubernetes/apresentacao/> |
| Documentos em PDF | <https://github.com/renzovaz/techflow-kubernetes/tree/main/docs/pdf> |

A apresentação online é a mesma usada no seminário. Use as setas para navegar, **F** para tela cheia e **O** para a visão geral.

## Materiais entregues

| # | Material | Onde está no repositório |
|---|---|---|
| 1 | Pesquisa base (fundamentação teórica e referências) | `docs/00-PESQUISA.md` |
| 2 | Planejamento do projeto (Etapa 1) | `docs/01-PLANEJAMENTO.md` |
| 3 | Aplicação TechFlow Portal (Node.js + HTML/CSS/JS) e Dockerfile | `app/` |
| 4 | Manifests Kubernetes (Namespace, ConfigMap, Secret, Deployment, Service, Ingress, HPA) | `k8s/` |
| 5 | Scripts de build e reset | `scripts/` |
| 6 | Apresentação em slides (28 slides, HTML) | `apresentacao/`, e em PDF: `docs/pdf/01-APRESENTACAO-SLIDES.pdf` |
| 7 | Roteiro de fala por slide | `docs/02-ROTEIRO.md` e PDF |
| 8 | Glossário | `docs/03-GLOSSARIO.md` e PDF |
| 9 | Guia da demonstração ao vivo | `docs/04-GUIA-DEMONSTRACAO.md` e PDF |
| 10 | Manifests YAML explicados campo a campo | `docs/05-YAML-EXPLICADO.md` e PDF |
| 11 | Perguntas prováveis e respostas | `docs/06-PERGUNTAS.md` e PDF |
| 12 | Instruções de instalação e execução | `README.md` |

## Evidências da execução real

- Todas as demonstrações (implantação, escala 1 → 3, Service, ConfigMap/Secret, auto-healing, atualização e rollback) foram executadas em um cluster **Minikube v1.39.0** com **Kubernetes v1.37.0** em 18/11/2026.
- As saídas reais do terminal estão registradas nos slides 19 a 23 (botão "Saída real registrada").
- Capturas reais do portal em execução no cluster: `apresentacao/img/portal-v1.png` (v1.0.0, azul) e `apresentacao/img/portal-v2.png` (v2.0.0, verde, após o rolling update).
- Na validação do rolling update, 200 requisições foram feitas durante a troca de versão, com 0 falhas (medição de laboratório, um nó, carga leve).
- Nos slides, o que é **execução real** e o que é **simulação visual** está identificado com selos diferentes.

## Como reproduzir

```bash
git clone https://github.com/renzovaz/techflow-kubernetes.git
cd techflow-kubernetes
minikube start --driver=docker --cpus=2 --memory=4096
./scripts/build-images.sh
kubectl apply -f k8s/
minikube service techflow-portal -n techflow
```

Instruções completas, inclusive para Windows, estão no `README.md`.
