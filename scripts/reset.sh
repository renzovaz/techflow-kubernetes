#!/usr/bin/env bash
# Remove tudo o que o laboratório criou (o Namespace leva junto todos os objetos).
kubectl delete namespace techflow --ignore-not-found
