# Imagem do TechFlow Portal.
# A versão é definida no build:  docker build --build-arg APP_VERSION=2.0.0 -t techflow-portal:2.0.0 .
FROM node:22-alpine

# Metadados da imagem (padrão OCI)
LABEL org.opencontainers.image.title="techflow-portal" \
      org.opencontainers.image.description="Aplicação de demonstração do laboratório Kubernetes"

ARG APP_VERSION=1.0.0
ARG APP_BROKEN=false
ENV NODE_ENV=production \
    PORT=8080 \
    APP_VERSION=${APP_VERSION} \
    APP_BROKEN=${APP_BROKEN}

WORKDIR /app
# Sem dependências externas: copiamos apenas o código.
COPY --chown=node:node package.json server.js ./
COPY --chown=node:node public ./public

# Boa prática de segurança: não executar como root (usuário "node", UID 1000).
USER node
EXPOSE 8080
CMD ["node", "server.js"]
