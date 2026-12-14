// Estado de navegação (não persiste).
import { mesDeHoje } from '../dominio/meses.js';

export const estado = { aba: 'hoje', mes: mesDeHoje(), meses: [], tudo: false, contaAberta: null, busca: '' };
