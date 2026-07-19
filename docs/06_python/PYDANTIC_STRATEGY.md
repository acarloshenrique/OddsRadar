# Estratégia Pydantic

## Etapa 1 — captura permissiva

Todos os payloads devem aceitar campos extras.

```python
class RawPayload(BaseModel):
    model_config = ConfigDict(extra="allow")
```

## Etapa 2 — inferência

Após capturar respostas:

- contabilizar presença e nulabilidade;
- inferir tipos;
- identificar discriminadores;
- separar envelopes de listas e objetos;
- comparar mainnet/devnet.

## Etapa 3 — modelos estáveis

Criar modelos fortes apenas para:

- campos usados pelo motor de decisão;
- chaves de persistência;
- timestamps;
- IDs;
- sequência;
- status;
- odds;
- placar.

## Regra

O payload bruto nunca deve ser descartado.
