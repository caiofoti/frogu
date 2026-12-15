import { MARCAS, COR_SEM_MARCA } from './config/marcas.js';
import { doCatalogo, semAcento } from './config/cartoes.js';

export const corMarca = nome =>
  doCatalogo(nome)?.cor ?? MARCAS.find(([re]) => re.test(semAcento(nome)))?.[2] ?? COR_SEM_MARCA;
