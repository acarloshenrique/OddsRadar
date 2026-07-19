# Runbook de descoberta contratual autorizada

Este runbook cobre descoberta contratual autorizada, de baixo volume e com
preservação de evidências.

## 1. Primeiro contato: guest/start

```bash
python -m scripts.discovery.probe_guest   --origin https://txline-dev.txodds.com
```

Resultado esperado:

- status HTTP;
- content-type;
- campos de primeiro nível;
- captura mascarada em `samples/live/guest/`.

## 2. Ativação

A ativação depende do fluxo on-chain e da assinatura da wallet. Não invente o
body. Capture o body real do exemplo oficial e registre:

- transação;
- wallet pública;
- assinatura;
- ligas;
- JWT;
- resposta e erros.

## 3. Primeiro GET

Depois de obter JWT e API token:

```bash
python -m scripts.discovery.probe_gets   --origin https://txline-dev.txodds.com   --jwt "$TXLINE_GUEST_JWT"   --api-token "$TXLINE_API_TOKEN"
```

## 4. Perfil da resposta

```bash
python -m scripts.discovery.profile_capture samples/live/...json
python -m scripts.discovery.generate_observed_schema samples/live/...json
```

## 5. Critério de evidência

Cada endpoint precisa de:

1. sucesso;
2. erro sem JWT;
3. erro com JWT inválido;
4. erro com API token inválido;
5. resposta vazia;
6. resposta não vazia;
7. parâmetros válidos e inválidos;
8. schema observado;
9. teste automatizado;
10. decisão de persistência.

## Limites

- uma chamada por cenário durante descoberta;
- sem paralelismo agressivo;
- sem fuzzing indiscriminado;
- sem bypass de autenticação;
- sem usar mainnet antes de validar devnet;
- nunca salvar segredo em texto aberto.
