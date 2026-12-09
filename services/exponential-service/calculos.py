import math
from typing import Any


#Jose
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
    # bool hereda de int en Python; se descarta para evitar que True/False pasen como 1/0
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


def _validar_lambda(lam: Any) -> float:
    tasa = _validar_numero(lam, field="parameters.lambda", nombre="lambda")
    if tasa <= 0:
        raise ContractError(
            code="INVALID_PARAMETER",
            message="lambda debe ser un número mayor que 0",
            field="parameters.lambda",
        )
    return tasa


def calcular_x0_dado_a(lam: Any, a: Any, field_prob: str = "rightTailProb") -> float:
    """
    Calcula x0 tal que P(X > x0) = a para X ~ Exponencial(lambda), donde lambda es tasa.
    - lam: tasa > 0
    - a: probabilidad en el intervalo (0, 1]
    - field_prob: nombre del campo JSON que acuerde el comité para la probabilidad
    """
    tasa = _validar_lambda(lam)
    prob = _validar_numero(a, field=field_prob, nombre=field_prob)

    if prob <= 0 or prob > 1:
        raise ContractError(
            code="OUT_OF_RANGE",
            message=f"{field_prob} debe estar en el intervalo (0, 1]",
            field=field_prob,
        )

    # Evita devolver -0.0 cuando prob == 1.0
    if prob == 1.0:
        return 0.0

    x0 = -math.log(prob) / tasa
    return round(x0, 4)

#Julio
def calcular_momentos(lam: Any) -> dict[str, float]:
    """Momentos respecto al origen: m_k = k! / lambda^k."""
    tasa = _validar_lambda(lam)
    return {f"m{k}": round(math.factorial(k) / tasa**k, 4) for k in range(1, 5)}


#Raul
def generar_serie(lam: Any, x0: float, puntos: int = 200) -> list[dict[str, float]]:
    """Serie PDF/CDF desde 0 hasta el percentil 99.9 (o 1.3*x0 si es mayor)."""
    tasa = _validar_lambda(lam)
    limite = max(-math.log(0.001) / tasa, x0 * 1.3)
    serie = []
    for i in range(puntos + 1):
        x = limite * i / puntos
        serie.append({
            "x": round(x, 4),
            "pdf": round(tasa * math.exp(-tasa * x), 4),
            "cdf": round(1 - math.exp(-tasa * x), 4),
        })
    return serie

#Diego


if __name__ == "__main__":
    # Prueba rápida en consola
    ejemplo_lambda = 2.0
    ejemplo_a = 0.1
    resultado = calcular_x0_dado_a(ejemplo_lambda, ejemplo_a)
    print(f"Para lambda={ejemplo_lambda} y P(X > x0)={ejemplo_a} -> x0 = {resultado}")