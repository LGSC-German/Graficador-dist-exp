import logging
import os
import time

from fastapi import FastAPI, Request, Body
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from calculos import (
    calcular_x0_dado_a, calcular_momentos, generar_serie, ContractError,
)

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO").upper(), format="%(message)s")
log = logging.getLogger("exponential")

app = FastAPI(title="Exponencial - x0")


@app.middleware("http")
async def log_requests(request: Request, call_next):
    inicio = time.perf_counter()
    response = await call_next(request)
    ms = (time.perf_counter() - inicio) * 1000
    log.info(f"{request.method} {request.url.path} {response.status_code} {ms:.1f}ms")
    return response


@app.exception_handler(ContractError)
async def contract_error_handler(request: Request, exc: ContractError):
    return JSONResponse(status_code=exc.status_code, content=exc.to_dict())


@app.exception_handler(RequestValidationError)
async def validation_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(status_code=400, content={"error": {
        "code": "INVALID_PARAMETER",
        "message": "El cuerpo de la petición no es un JSON válido",
        "field": "body",
    }})


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/api/v1/distributions/exponential/x0")
def x0(body: dict = Body(...)):
    lam = (body.get("parameters") or {}).get("lambda")
    prob = body.get("rightTailProb")
    valor_x0 = calcular_x0_dado_a(lam, prob)
    tasa = float(lam)
    return {
        "distribution": "exponential",
        "parameters": {"lambda": lam},
        "rightTailProb": prob,
        "x0": valor_x0,
        "probabilities": {
            "rightTail": round(prob, 4),
            "leftTail": round(1 - prob, 4),
        },
        "moments": calcular_momentos(lam),
        "stats": {
            "mean": round(1 / tasa, 4),
            "variance": round(1 / tasa**2, 4),
            "stdDev": round(1 / tasa, 4),
        },
        "series": generar_serie(lam, valor_x0),
    }