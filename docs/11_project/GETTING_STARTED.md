# Como executar

## Pré-requisitos

- Python 3.12+
- Docker e Docker Compose
- PostgreSQL 17, fornecido pelo Compose

## Instalação local

```bash
python -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env
pytest
uvicorn app.main:app --reload --port 8100
```

No Windows PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
Copy-Item .env.example .env
pytest
uvicorn app.main:app --reload --port 8100
```

## Docker

```bash
docker compose up --build
```

## Endereços

- Swagger: `http://localhost:8100/docs`
- Health: `http://localhost:8100/health`

## Segurança

Nunca versionar:

- `.env`;
- JWT;
- API token;
- private key;
- wallet signature;
- respostas brutas sem mascaramento.
