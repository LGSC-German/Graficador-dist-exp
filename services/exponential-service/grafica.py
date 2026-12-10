import math
from typing import Any


class ContractError(Exception):
    """Error estructurado con el formato JSON y código HTTP del contrato."""

    def __init__(self, code: str, message: str, field: str, status_code: int = 400):
        super().__init__(message)
        self.code = code
        self.message = message
        self.field = field
        self.status_code = status_code

    def to_dict(self) -> dict[str, Any]:
        return {
            "error": {
                "code": self.code,
                "message": self.message,
                "field": self.field,
            }
        }


def _validar_numero(valor: Any, field: str, nombre: str) -> float:
    if valor is None:
        raise ContractError(
            code="MISSING_PARAMETER",
            message=f"{nombre} es obligatorio",
            field=field,
        )
    if isinstance(valor, bool) or not isinstance(valor, (int, float)):
        raise ContractError(
            code="INVALID_PARAMETER",
            message=f"{nombre} debe ser un número válido",
            field=field,
        )
    if not math.isfinite(valor):
        raise ContractError(
            code="INVALID_PARAMETER",
            message=f"{nombre} debe ser un número finito",
            field=field,
        )
    return float(valor)


def _validar_entero(valor: Any, field: str, nombre: str) -> int:
    if valor is None:
        raise ContractError(
            code="MISSING_PARAMETER",
            message=f"{nombre} es obligatorio",
            field=field,
        )
    if isinstance(valor, bool) or not isinstance(valor, int):
        raise ContractError(
            code="INVALID_PARAMETER",
            message=f"{nombre} debe ser un número entero",
            field=field,
        )
    return valor


def _validar_lambda(lam: Any) -> float:
    tasa = _validar_numero(lam, field="parameters.lambda", nombre="lambda")
    if tasa <= 0:
        raise ContractError(
            code="INVALID_PARAMETER",
            message="lambda debe ser un número mayor que 0",
            field="parameters.lambda",
        )
    return tasa


def _evaluar_punto_exponencial(x: float, lam: float) -> dict[str, float]:
    """
    Calcula PDF y CDF de la exponencial en un punto x.
    Regla del contrato: fuera del soporte (x < 0), PDF = 0 y CDF = 0 (no es error).
    """
    if x < 0:
        pdf = 0.0
        cdf = 0.0
    else:
        pdf = lam * math.exp(-lam * x)
        cdf = 1.0 - math.exp(-lam * x)

    # Evita -0.0 al redondear a 4 decimales
    x_redondeado = 0.0 if round(x, 4) == 0 else round(x, 4)
    return {
        "x": x_redondeado,
        "pdf": round(pdf, 4),
        "cdf": round(cdf, 4),
    }


def generar_series_exponencial(
    lam: Any,
    rango: dict[str, Any] | None = None,
    puntos_por_defecto: int = 200,
) -> list[dict[str, float]]:
    """
    Genera la lista 'series' de puntos {x, pdf, cdf} para que el frontend grafique.
    - lam: parámetro lambda > 0
    - rango: diccionario opcional {"from": float, "to": float, "points": int}
    """
    tasa = _validar_lambda(lam)

    # 1. Determinar inicio (from), fin (to) y cantidad de puntos (points)
    if rango is None:
        # Si no envían range, el contrato recomienda [0, percentil 99.9]
        inicio = 0.0
        fin = -math.log(1.0 - 0.999) / tasa
        puntos = puntos_por_defecto
    else:
        if not isinstance(rango, dict):
            raise ContractError(
                code="INVALID_PARAMETER",
                message="range debe ser un objeto con from, to y points",
                field="range",
            )

        inicio = _validar_numero(rango.get("from"), field="range.from", nombre="range.from")
        fin = _validar_numero(rango.get("to"), field="range.to", nombre="range.to")

        if inicio >= fin:
            raise ContractError(
                code="INVALID_PARAMETER",
                message="range.from debe ser menor que range.to",
                field="range.from",
            )

        # Si envían range sin 'points', usamos 200 por defecto
        raw_points = rango.get("points", puntos_por_defecto)
        puntos = _validar_entero(raw_points, field="range.points", nombre="range.points")

        # Regla del contrato: máximo 1000 puntos (y mínimo 2 para trazar una línea)
        if puntos < 2 or puntos > 1000:
            raise ContractError(
                code="OUT_OF_RANGE",
                message="range.points debe estar entre 2 y 1000",
                field="range.points",
            )

    # 2. Calcular el tamaño de paso (step) y muestrear los puntos
    paso = (fin - inicio) / (puntos - 1)
    series: list[dict[str, float]] = []

    for i in range(puntos):
        # En el último índice forzamos 'fin' exacto para evitar drift de punto flotante
        x_actual = fin if i == puntos - 1 else inicio + i * paso
        series.append(_evaluar_punto_exponencial(x_actual, tasa))

    return series


if __name__ == "__main__":
    # Ejemplo 1: Sin enviar range (usa rango automático hasta percentil 99.9)
    serie_auto = generar_series_exponencial(lam=1.5)
    print(f"Serie automática ({len(serie_auto)} puntos):")
    print("Primeros 3:", serie_auto[:3])
    print("Últimos 2: ", serie_auto[-2:])

    # Ejemplo 2: Con range personalizado (incluyendo valores negativos fuera del soporte)
    serie_custom = generar_series_exponencial(
        lam=1.0,
        rango={"from": -1, "to": 4.0, "points": 6},
    )
    print("\nSerie personalizada (-1 a 4, 6 puntos):")
    for punto in serie_custom:
        print(punto)
        