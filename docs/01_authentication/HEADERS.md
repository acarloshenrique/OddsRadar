# Headers

## Guest start

Nenhum header especial confirmado.

## Purchase quote

```http
Content-Type: application/json
Authorization: Bearer <guest-jwt>
```

## Activate

```http
Content-Type: application/json
Authorization: Bearer <guest-jwt>
```

## REST protegido

```http
Authorization: Bearer <guest-jwt>
X-Api-Token: <activated-api-token>
Accept: application/json
```

## SSE

```http
Accept: text/event-stream
Accept-Encoding: deflate
Authorization: Bearer <guest-jwt>
X-Api-Token: <activated-api-token>
```

`Accept-Encoding: deflate` aparece explicitamente nos exemplos SSE.
