#Momentos de la distribución exponencial f(x) = λ e^(-λx), x >= 0.

from fractions import Fraction
from math import comb, factorial
 
 
def momento_origen(n, lam=1):
    """E[X^n] = n!/λ^n  (λ puede ser int, float o Fraction)."""
    return factorial(n) / lam**n
 
 
def momento_central(n, lam=1):
    """μ_n = E[(X-μ)^n], con μ = 1/λ. Se desarrolla el binomio:
    Σ_k C(n,k) E[X^k] (-μ)^(n-k)."""
    mu = 1 / lam
    return sum(comb(n, k) * momento_origen(k, lam) * (-mu) ** (n - k)
               for k in range(n + 1))
 
 
def resumen(lam=1):
    var = momento_central(2, lam)
    return {
        "media": momento_origen(1, lam),
        "varianza": var,
        "asimetria": momento_central(3, lam) / var ** 1.5,
        "curtosis": momento_central(4, lam) / var ** 2,
    }
 
 
if __name__ == "__main__":
    N = int(input("Número de momentos: ") or 4)
    lam = Fraction(input("λ: ").strip() or "1")
 
    for n in range(1, N + 1):
        print(f"E[X^{n}] = {momento_origen(n, lam)}")
    r = resumen(lam)
    print(f"media     = {r['media']}")
    print(f"varianza  = {r['varianza']}")
    print(f"asimetria = {float(r['asimetria']):.4g}")
    print(f"curtosis  = {float(r['curtosis']):.4g}")
 