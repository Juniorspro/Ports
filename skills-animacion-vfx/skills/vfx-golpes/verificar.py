"""Verificá el contenido de la skill extraída con Python 3, sin instalar paquetes."""
from pathlib import Path
import hashlib
import sys

def main():
    raiz = Path(__file__).resolve().parent
    lista = (raiz / "ARCHIVOS.sha256").read_text(encoding="utf-8").splitlines()
    errores = []
    for fila in lista:
        huella, ruta = fila.split("  ", 1)
        archivo = raiz / ruta
        if raiz not in archivo.resolve().parents or not archivo.is_file():
            errores.append("Falta el archivo " + ruta)
        elif hashlib.sha256(archivo.read_bytes()).hexdigest() != huella:
            errores.append("Cambió el archivo " + ruta)
    if errores:
        print("\n".join(errores))
        return 1
    print(f"Fulgor HD 4.1 · {len(lista)} archivos verificados.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
