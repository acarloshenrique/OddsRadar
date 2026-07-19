# Decide Stack — visão do projeto

O Decide Stack é uma plataforma de inteligência de decisão para futebol. No
hackathon, o caso demonstrável é a análise de substituições: o sistema recebe o
estado da partida e os perfis dos jogadores, calcula mudanças de características,
produz evidências, hipóteses, riscos e sinais que devem ser observados nos minutos
seguintes.

## Princípio

A plataforma não promete prever o futuro. Ela organiza fatos, mudanças,
incertezas e evidências para melhorar a decisão humana.

## Escopo do hackathon

- capturar dados TxLINE;
- armazenar payloads brutos no PostgreSQL 17;
- normalizar apenas os campos necessários;
- analisar uma substituição;
- explicar a mudança provável com incerteza explícita;
- demonstrar replay e rastreabilidade.

## Fora do escopo imediato

- microserviços;
- Kubernetes;
- modelos preditivos complexos;
- agentes;
- normalização completa de todos os esportes;
- trading automatizado.
