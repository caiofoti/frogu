"""Transforma as ilustrações da pasta ilustracoes/ em arquivos prontos para o app.

Fundo magenta (#FF00FF) vira transparente.
  nome.png                 -> public/icons/ilustracoes/nome.webp  (imagem única, cortada rente)
  nome__4x2.png            -> public/icons/animacoes/nome.webp    (folha de quadros 4 colunas x 2 linhas,
                              refeita como uma faixa horizontal) e registro em src/lib/config/animacoes.json
  nome__4x2__12fps.png     -> o mesmo, com 12 quadros por segundo (padrão 8)
  nome__4x2__6fps__q1-1-5-6.png -> só os quadros 1,1,5,6 nessa ordem (repetir segura o quadro)
  grade__3x2__a-b-c-d-e-f.png -> folha de ícones (3 colunas x 2 linhas) cortada em a.webp, b.webp...
                              na ordem de leitura; nomes com cat_ vão para icons/objetos (ícones de categoria)
                              e os demais para icons/ilustracoes. Use _ dentro do nome, - só para separar

Uso: python ferramentas/ilustracoes.py [pasta]   (padrão: ilustracoes/)
"""
import json
import re
import sys
from pathlib import Path

from PIL import Image, ImageFilter

RAIZ = Path(__file__).resolve().parent.parent
ALTURA_QUADRO = 256          # lado maior de cada quadro, em pixels
LADO_UNICA = 512             # lado maior de uma imagem única
TOLERANCIA = 70              # distância ao magenta para virar transparente


def sem_fundo(imagem):
    """Magenta vira transparente; a borda é suavizada para não deixar halo rosa."""
    imagem = imagem.convert('RGBA')
    px = imagem.load()
    for y in range(imagem.height):
        for x in range(imagem.width):
            r, g, b, _ = px[x, y]
            distancia = abs(r - 255) + g + abs(b - 255)
            if distancia < TOLERANCIA:
                px[x, y] = (0, 0, 0, 0)
            elif distancia < TOLERANCIA * 2:  # franja: tira o rosa e deixa meio transparente
                alfa = int(255 * (distancia - TOLERANCIA) / TOLERANCIA)
                px[x, y] = (min(r, 255 - (b - g) // 2), g, min(b, 255 - (r - g) // 2), alfa)
    return tirar_rosa(imagem)


def tirar_rosa(imagem):
    """Perto da borda, tira o magenta que o JPEG espalhou: o tom some sem mexer nas cores do desenho."""
    alfa = imagem.getchannel('A')
    perto = alfa.filter(ImageFilter.MinFilter(9)).load()  # < 255 = a até 4 px de um vazio
    px = imagem.load()
    for y in range(imagem.height):
        for x in range(imagem.width):
            r, g, b, a = px[x, y]
            if a and perto[x, y] < 255:
                m = min(r, b) - g
                if m > 0:
                    px[x, y] = (r - m, g, b - m, a)
    return imagem


def recortar_rente(imagem):
    caixa = imagem.getbbox()
    return imagem.crop(caixa) if caixa else imagem


def cabe(imagem, lado):
    escala = lado / max(imagem.size)
    return imagem.resize((max(1, round(imagem.width * escala)), max(1, round(imagem.height * escala))), Image.LANCZOS)


def unica(arquivo, destino):
    saida = cabe(recortar_rente(sem_fundo(Image.open(arquivo))), LADO_UNICA)
    saida.save(destino / f'{arquivo.stem}.webp', quality=92, method=6)
    return arquivo.stem


def grade(arquivo, colunas, linhas, nomes, destino, objetos):
    folha = sem_fundo(Image.open(arquivo))
    if len(nomes) != colunas * linhas:
        raise ValueError(f'{arquivo.name}: {colunas}x{linhas} células, mas {len(nomes)} nomes')
    w, h = folha.width // colunas, folha.height // linhas
    for i, nome in enumerate(nomes):
        c, l = i % colunas, i // colunas
        cabe(recortar_rente(folha.crop((c * w, l * h, (c + 1) * w, (l + 1) * h))), LADO_UNICA).save((objetos if nome.startswith('cat_') else destino) / f'{nome}.webp', quality=92, method=6)
    return nomes


def animacao(arquivo, colunas, linhas, fps, destino, registro, ordem=None):
    nome = arquivo.stem.split('__')[0]
    folha = sem_fundo(Image.open(arquivo))
    w, h = folha.width // colunas, folha.height // linhas
    quadros = [folha.crop((c * w, l * h, (c + 1) * w, (l + 1) * h)) for l in range(linhas) for c in range(colunas)]
    # a mesma caixa para todos os quadros: o personagem não "treme" entre um quadro e outro
    caixas = [q.getbbox() for q in quadros if q.getbbox()]
    if not caixas:
        raise ValueError(f'{arquivo.name}: nenhum quadro com desenho (o fundo é magenta #FF00FF?)')
    esq, topo = min(c[0] for c in caixas), min(c[1] for c in caixas)
    dir_, base = max(c[2] for c in caixas), max(c[3] for c in caixas)
    quadros = [cabe(q.crop((esq, topo, dir_, base)), ALTURA_QUADRO) for q in quadros]
    if ordem:  # ex.: q1-1-1-5-6-7 repete e reordena quadros (1 = primeiro)
        quadros = [quadros[i - 1] for i in ordem]
    lw, lh = quadros[0].size
    faixa = Image.new('RGBA', (lw * len(quadros), lh), (0, 0, 0, 0))
    for i, q in enumerate(quadros):
        faixa.paste(q, (i * lw, 0))
    faixa.save(destino / f'{nome}.webp', quality=90, method=6)
    registro[nome] = {'quadros': len(quadros), 'largura': lw, 'altura': lh, 'fps': fps}
    return nome, len(quadros)


def main():
    pasta = Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / 'ilustracoes'
    imagens = RAIZ / 'public' / 'icons' / 'ilustracoes'
    animacoes = RAIZ / 'public' / 'icons' / 'animacoes'
    objetos = RAIZ / 'public' / 'icons' / 'objetos'
    registro_arq = RAIZ / 'src' / 'lib' / 'config' / 'animacoes.json'
    imagens.mkdir(parents=True, exist_ok=True)
    animacoes.mkdir(parents=True, exist_ok=True)
    registro = json.loads(registro_arq.read_text(encoding='utf-8')) if registro_arq.exists() else {}

    for arquivo in sorted(p for p in pasta.iterdir() if p.suffix.lower() in {'.png', '.jpg', '.jpeg', '.webp'}):
        m = re.fullmatch(r'(.+?)__(\d+)x(\d+)(?:__(\d+)fps)?(?:__q([\d-]+))?', arquivo.stem)
        g = re.fullmatch(r'grade__(\d+)x(\d+)__(.+)', arquivo.stem)
        try:
            if g:
                print('grade   ', ', '.join(grade(arquivo, int(g[1]), int(g[2]), g[3].split('-'), imagens, objetos)))
            elif m:
                nome, n = animacao(arquivo, int(m[2]), int(m[3]), int(m[4] or 8), animacoes, registro, [int(x) for x in m[5].split("-")] if m[5] else None)
                print(f'animação {nome}: {n} quadros')
            else:
                print(f'imagem   {unica(arquivo, imagens)}')
        except Exception as erro:  # um arquivo ruim não derruba os outros
            print(f'ERRO {arquivo.name}: {erro}')
    registro_arq.write_text(json.dumps(dict(sorted(registro.items())), indent=2, ensure_ascii=False) + '\n', encoding='utf-8')


main()
