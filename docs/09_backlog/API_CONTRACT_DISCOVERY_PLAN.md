# Plano de descoberta contratual autorizada da API

## Fase 0 — segurança

- usar devnet primeiro;
- não registrar secret key;
- mascarar JWT, API token e wallet signature;
- armazenar somente public key;
- limitar volume das chamadas;
- usar timeout e cancelamento.

## Fase 1 — guest auth

1. `POST /auth/guest/start`
2. capturar:
   - status;
   - headers;
   - JSON integral;
   - expiração do JWT;
   - comportamento em múltiplas emissões.

## Fase 2 — endpoints sem API token

Testar apenas os explicitamente permitidos:

- purchase quote, quando necessário;
- activation após subscribe.

## Fase 3 — ativação

Capturar contrato real de `/api/token/activate`:

- body aceito;
- tipos;
- erros por assinatura inválida;
- erros por ambiente divergente;
- formato da resposta;
- duração do API token.

## Fase 4 — GETs em ordem

1. `/api/fixtures/snapshot`
2. `/api/odds/snapshot/{fixtureId}`
3. `/api/scores/snapshot/{fixtureId}`
4. `/api/scores/historical/{fixtureId}`
5. endpoints de updates
6. endpoints de validation

Para cada GET:

- chamada mínima;
- chamada com parâmetros;
- resposta vazia;
- fixture inválida;
- JWT expirado;
- API token inválido;
- liga fora do tier;
- captura de tipos e nulabilidade.

## Fase 5 — SSE

1. odds stream;
2. scores stream;
3. reconexão;
4. renovação de JWT;
5. duas conexões paralelas;
6. medição de heartbeat/silêncio;
7. comportamento de rate limit.

## Fase 6 — geração de contrato

Com respostas capturadas:

- gerar JSON Schema observado;
- gerar modelos Pydantic;
- gerar OpenAPI interno;
- criar fixtures de teste;
- criar replay.
