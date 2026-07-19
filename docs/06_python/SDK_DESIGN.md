# SDK Python mínimo para o hackathon

## Pacotes

```text
txline_client/
├── __init__.py
├── config.py
├── auth.py
├── client.py
├── sse.py
├── models.py
├── errors.py
└── raw_capture.py
```

## Responsabilidades

### `auth.py`
- iniciar guest JWT;
- renovar JWT;
- ativar API token;
- manter estado de autenticação.

### `client.py`
- cliente `httpx.AsyncClient`;
- headers automáticos;
- retry apenas em falhas seguras;
- captura de request/response;
- métodos para endpoints confirmados.

### `sse.py`
- odds stream;
- scores stream;
- reconexão;
- renovação de JWT em 401/403;
- persistência raw-first.

### `models.py`
Começar permissivo:

```python
class RawTxLinePayload(BaseModel):
    model_config = ConfigDict(extra="allow")
```

Somente endurecer os tipos depois de observar respostas reais.

## Regra do hackathon

Não bloquear a integração por causa de schemas incompletos. Persistir payload bruto, inferir modelos e evoluir.
