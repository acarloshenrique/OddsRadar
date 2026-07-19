# Streaming SSE

## Endpoints

```http
GET /api/odds/stream
GET /api/scores/stream
```

## Headers

```http
Accept: text/event-stream
Accept-Encoding: deflate
Authorization: Bearer <guest-jwt>
X-Api-Token: <activated-api-token>
```

## Comportamento observado

- conexão persistente;
- mensagens chegam em `event.data`;
- exemplos usam `EventSource`;
- em 401/403, renovam o JWT e repetem a conexão;
- múltiplas instâncias podem ser abertas;
- API token permanece o mesmo enquanto o JWT pode rotacionar.

## Recomendações para Python

- reconexão exponencial com jitter;
- renovação de JWT antes de recriar o stream;
- persistência do payload bruto antes do parsing;
- `Last-Event-ID` apenas se o servidor confirmar suporte;
- watchdog de silêncio;
- métricas de reconexão e latência.

## Modelo de envelope interno

```json
{
  "provider": "txline",
  "stream": "odds|scores",
  "received_at": "ISO-8601",
  "event_id": null,
  "event_type": null,
  "payload": {}
}
```
