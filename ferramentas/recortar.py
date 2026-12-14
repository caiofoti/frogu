"""Recorta uma folha de ilustrações em grade (fundo claro) em arquivos .webp transparentes.

Uso: python recortar.py [--claros] folha.jpg destino colunas linhas nome1 nome2 ...
--claros: para desenhos com partes claras (louça, papel); só o branco puro vira transparente.
"""
import sys
from collections import deque
from pathlib import Path

from PIL import Image, ImageFilter


def regioes(mascara, largura, altura):
    """Grupos de pixels vizinhos marcados na máscara."""
    visto = bytearray(largura * altura)
    for inicio in range(largura * altura):
        if not mascara[inicio] or visto[inicio]:
            continue
        visto[inicio] = 1
        fila, grupo = deque([inicio]), []
        while fila:
            p = fila.popleft()
            grupo.append(p)
            x, y = p % largura, p // largura
            for vx, vy in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                v = vy * largura + vx
                if 0 <= vx < largura and 0 <= vy < altura and mascara[v] and not visto[v]:
                    visto[v] = 1
                    fila.append(v)
        yield grupo


def recortar(folha, destino, colunas, linhas, nomes, claros=False):
    imagem = Image.open(folha).convert('RGB')
    w, h = imagem.size
    pixels = list(imagem.getdata())
    minimo, croma, branco, parte = (244, 10, 252, 0.9) if claros else (168, 36, 240, 0.7)
    claro = bytearray(min(p) >= minimo and max(p) - min(p) <= croma for p in pixels)

    # fundo: o que é claro e encosta na borda, mais os vãos brancos fechados (entre braços e pernas)
    alfa = bytearray(b'\xff') * (w * h)
    for grupo in regioes(claro, w, h):
        borda = any(p % w in (0, w - 1) or p // w in (0, h - 1) for p in grupo)
        vao = len(grupo) > 90 and sum(min(pixels[p]) >= branco for p in grupo) > len(grupo) * parte
        if borda or vao:
            for p in grupo:
                alfa[p] = 0

    mascara = Image.frombytes('L', (w, h), bytes(alfa)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
    imagem.putalpha(mascara)
    Path(destino).mkdir(parents=True, exist_ok=True)
    for i, nome in enumerate(nomes):
        x, y = i % colunas, i // colunas
        celula = imagem.crop((x * w // colunas, y * h // linhas, (x + 1) * w // colunas, (y + 1) * h // linhas))
        caixa = celula.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox()
        celula.crop(caixa).save(Path(destino) / f'{nome}.webp', quality=90, method=6)
        print(nome, celula.crop(caixa).size)


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '--claros']
    folha, destino, colunas, linhas, *nomes = args
    recortar(folha, destino, int(colunas), int(linhas), nomes, '--claros' in sys.argv)
