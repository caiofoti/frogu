// Cada item é uma versão do esquema (PRAGMA user_version). Só acrescente no fim.
const MES = c => `${c} TEXT NOT NULL CHECK(${c} GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]')`;
const INDICE = c => `(CAST(substr(${c},1,4) AS INTEGER)*12 + CAST(substr(${c},6,2) AS INTEGER))`;

export const MIGRACOES = [`
CREATE TABLE config(chave TEXT PRIMARY KEY, valor TEXT NOT NULL) STRICT;

CREATE TABLE conta(
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL UNIQUE,
  tipo TEXT NOT NULL CHECK(tipo IN ('cartao','folha','outro')),
  cor INTEGER NOT NULL DEFAULT 0,
  dia_fecha INTEGER CHECK(dia_fecha BETWEEN 1 AND 31),
  dia_vence INTEGER CHECK(dia_vence BETWEEN 1 AND 31),
  limite_total INTEGER CHECK(limite_total >= 0)
) STRICT;

-- retrato do cartão em um mês: fatura e limite informados pelo banco
CREATE TABLE fatura(
  conta_id INTEGER NOT NULL REFERENCES conta(id) ON DELETE CASCADE,
  ${MES('mes')},
  valor_informado INTEGER,
  limite_disponivel INTEGER,
  PRIMARY KEY(conta_id, mes)
) STRICT;

CREATE TABLE categoria(id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE COLLATE NOCASE) STRICT;

CREATE TABLE lancamento(
  id INTEGER PRIMARY KEY,
  conta_id INTEGER NOT NULL REFERENCES conta(id),
  categoria_id INTEGER NOT NULL REFERENCES categoria(id),
  descricao TEXT NOT NULL CHECK(length(trim(descricao)) > 0),
  valor INTEGER NOT NULL CHECK(valor > 0),          -- centavos, por mês
  ${MES('inicio')},                                  -- 1º mês de pagamento
  parc_ini INTEGER,
  parc_total INTEGER,
  recorrente INTEGER NOT NULL DEFAULT 0 CHECK(recorrente IN (0,1)),
  revisar TEXT,
  criado_em TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK((parc_ini IS NULL AND parc_total IS NULL) OR
        (parc_ini IS NOT NULL AND parc_total IS NOT NULL AND parc_ini BETWEEN 1 AND parc_total AND recorrente = 0))
) STRICT;
CREATE INDEX ix_lancamento_conta ON lancamento(conta_id);
CREATE INDEX ix_lancamento_categoria ON lancamento(categoria_id);

CREATE TABLE receita(
  id INTEGER PRIMARY KEY,
  descricao TEXT NOT NULL,
  valor INTEGER NOT NULL CHECK(valor > 0),
  ${MES('inicio')},
  recorrente INTEGER NOT NULL DEFAULT 1 CHECK(recorrente IN (0,1))
) STRICT;

-- meses do horizonte configurado
CREATE VIEW v_mes AS
WITH RECURSIVE m(dia) AS (
  SELECT valor || '-01' FROM config WHERE chave = 'mes_inicial'
  UNION ALL
  SELECT date(dia, '+1 month') FROM m WHERE dia < (SELECT valor || '-01' FROM config WHERE chave = 'mes_final')
) SELECT strftime('%Y-%m', dia) AS mes FROM m;

-- um registro por lançamento em cada mês em que ele é pago
CREATE VIEW v_mensal AS
SELECT m.mes, l.id, l.descricao, l.valor, l.revisar, l.parc_total,
  c.id AS conta_id, c.nome AS conta, c.tipo AS conta_tipo, c.cor, k.nome AS categoria,
  CASE WHEN l.recorrente THEN 'Fixo' WHEN l.parc_total IS NOT NULL THEN 'Parcelado' ELSE 'Avulso' END AS tipo,
  l.parc_ini + ${INDICE('m.mes')} - ${INDICE('l.inicio')} AS parcela
FROM v_mes m
JOIN lancamento l ON m.mes >= l.inicio
JOIN conta c ON c.id = l.conta_id
JOIN categoria k ON k.id = l.categoria_id
WHERE l.recorrente
   OR (l.parc_total IS NULL AND m.mes = l.inicio)
   OR l.parc_ini + ${INDICE('m.mes')} - ${INDICE('l.inicio')} <= l.parc_total;

CREATE VIEW v_receita_mensal AS
SELECT m.mes, r.id, r.descricao, r.valor, r.recorrente FROM v_mes m
JOIN receita r ON (r.recorrente AND m.mes >= r.inicio) OR m.mes = r.inicio;
`, `
-- v2: encerrar um lançamento a partir de um mês e marcar contas pagas
ALTER TABLE lancamento ADD COLUMN fim TEXT;      -- último mês em que é cobrado
CREATE TABLE pagamento(
  conta_id INTEGER NOT NULL REFERENCES conta(id) ON DELETE CASCADE,
  ${MES('mes')},
  PRIMARY KEY(conta_id, mes)
) STRICT;

DROP VIEW v_mensal;
CREATE VIEW v_mensal AS
SELECT m.mes, l.id, l.descricao, l.valor, l.revisar, l.parc_total,
  c.id AS conta_id, c.nome AS conta, c.tipo AS conta_tipo, c.cor, k.nome AS categoria,
  CASE WHEN l.recorrente THEN 'Fixo' WHEN l.parc_total IS NOT NULL THEN 'Parcelado' ELSE 'Avulso' END AS tipo,
  l.parc_ini + ${INDICE('m.mes')} - ${INDICE('l.inicio')} AS parcela
FROM v_mes m
JOIN lancamento l ON m.mes >= l.inicio AND (l.fim IS NULL OR m.mes <= l.fim)
JOIN conta c ON c.id = l.conta_id
JOIN categoria k ON k.id = l.categoria_id
WHERE l.recorrente
   OR (l.parc_total IS NULL AND m.mes = l.inicio)
   OR l.parc_ini + ${INDICE('m.mes')} - ${INDICE('l.inicio')} <= l.parc_total;
`, `
-- v3: saldo em conta acompanha o que foi pago e recebido
ALTER TABLE pagamento ADD COLUMN valor INTEGER NOT NULL DEFAULT 0;
CREATE TABLE recebimento(
  receita_id INTEGER NOT NULL REFERENCES receita(id) ON DELETE CASCADE,
  ${MES('mes')},
  valor INTEGER NOT NULL,
  PRIMARY KEY(receita_id, mes)
) STRICT;
`, `
-- v4: orçamento por categoria e objetivos de economia
CREATE TABLE orcamento(
  categoria_id INTEGER PRIMARY KEY REFERENCES categoria(id) ON DELETE CASCADE,
  limite INTEGER NOT NULL CHECK(limite > 0)
) STRICT;
CREATE TABLE objetivo(
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL CHECK(length(trim(nome)) > 0),
  alvo INTEGER NOT NULL CHECK(alvo > 0),
  guardado INTEGER NOT NULL DEFAULT 0 CHECK(guardado >= 0),
  ${MES('prazo')}
) STRICT;
`, `
-- v5: contas que não são cartão são pagas item por item
CREATE TABLE pagamento_item(
  lancamento_id INTEGER NOT NULL REFERENCES lancamento(id) ON DELETE CASCADE,
  ${MES('mes')},
  valor INTEGER NOT NULL,
  PRIMARY KEY(lancamento_id, mes)
) STRICT;
INSERT INTO pagamento_item
  SELECT v.id, p.mes, v.valor FROM pagamento p
  JOIN v_mensal v ON v.conta_id = p.conta_id AND v.mes = p.mes WHERE v.conta_tipo = 'outro';
DELETE FROM pagamento WHERE conta_id IN (SELECT id FROM conta WHERE tipo = 'outro');
`, `
-- v6: movimentações que de fato aconteceram (extratos), separadas do planejamento
CREATE TABLE movimento(
  id INTEGER PRIMARY KEY,
  data TEXT NOT NULL CHECK(data GLOB '????-??-??'),
  origem TEXT NOT NULL,
  descricao TEXT NOT NULL,
  categoria_id INTEGER NOT NULL REFERENCES categoria(id),
  tipo TEXT NOT NULL CHECK(tipo IN ('gasto','entrada','fatura','estorno','transferencia')),
  valor INTEGER NOT NULL
) STRICT;
CREATE INDEX movimento_data ON movimento(data);
`, `
-- v7: cobrança por vez (sessão, aula...): valor é o preço de uma, qtd quantas por mês
ALTER TABLE lancamento ADD COLUMN qtd INTEGER CHECK(qtd > 0);
CREATE TABLE quantidade(
  lancamento_id INTEGER NOT NULL REFERENCES lancamento(id) ON DELETE CASCADE,
  ${MES('mes')},
  qtd INTEGER NOT NULL CHECK(qtd >= 0),             -- ajuste de um mês
  PRIMARY KEY(lancamento_id, mes)
) STRICT;

DROP VIEW v_mensal;
CREATE VIEW v_mensal AS
SELECT m.mes, l.id, l.descricao, l.valor * COALESCE(q.qtd, l.qtd, 1) AS valor, l.valor AS unitario,
  CASE WHEN l.qtd IS NOT NULL THEN COALESCE(q.qtd, l.qtd) END AS qtd, l.revisar, l.parc_total,
  c.id AS conta_id, c.nome AS conta, c.tipo AS conta_tipo, c.cor, k.nome AS categoria,
  CASE WHEN l.recorrente THEN 'Fixo' WHEN l.parc_total IS NOT NULL THEN 'Parcelado' ELSE 'Avulso' END AS tipo,
  l.parc_ini + ${INDICE('m.mes')} - ${INDICE('l.inicio')} AS parcela
FROM v_mes m
JOIN lancamento l ON m.mes >= l.inicio AND (l.fim IS NULL OR m.mes <= l.fim)
JOIN conta c ON c.id = l.conta_id
JOIN categoria k ON k.id = l.categoria_id
LEFT JOIN quantidade q ON q.lancamento_id = l.id AND q.mes = m.mes
WHERE l.recorrente
   OR (l.parc_total IS NULL AND m.mes = l.inicio)
   OR l.parc_ini + ${INDICE('m.mes')} - ${INDICE('l.inicio')} <= l.parc_total;
`, `
-- v8: dia do mês em que cada entrada cai
ALTER TABLE receita ADD COLUMN dia INTEGER CHECK(dia BETWEEN 1 AND 31);
DROP VIEW v_receita_mensal;
CREATE VIEW v_receita_mensal AS
SELECT m.mes, r.id, r.descricao, r.valor, r.recorrente, r.dia FROM v_mes m
JOIN receita r ON (r.recorrente AND m.mes >= r.inicio) OR m.mes = r.inicio;
`, `
-- v9: a compra lançada no app também é uma movimentação, ligada ao lançamento
ALTER TABLE movimento ADD COLUMN lancamento_id INTEGER REFERENCES lancamento(id) ON DELETE CASCADE;
`, `
-- v10: dinheiro guardado fora da conta corrente (poupança, reserva)
CREATE TABLE reserva(
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL UNIQUE CHECK(length(trim(nome)) > 0),
  valor INTEGER NOT NULL CHECK(valor >= 0),
  data TEXT NOT NULL CHECK(data GLOB '????-??-??')
) STRICT;
`, `
-- v11: despesa dedutível no imposto de renda
ALTER TABLE lancamento ADD COLUMN ir TEXT CHECK(ir IN ('saude','educacao','previdencia','pensao','outros'));

DROP VIEW v_mensal;
CREATE VIEW v_mensal AS
SELECT m.mes, l.id, l.descricao, l.valor * COALESCE(q.qtd, l.qtd, 1) AS valor, l.valor AS unitario,
  CASE WHEN l.qtd IS NOT NULL THEN COALESCE(q.qtd, l.qtd) END AS qtd, l.revisar, l.parc_total, l.ir,
  c.id AS conta_id, c.nome AS conta, c.tipo AS conta_tipo, c.cor, k.nome AS categoria,
  CASE WHEN l.recorrente THEN 'Fixo' WHEN l.parc_total IS NOT NULL THEN 'Parcelado' ELSE 'Avulso' END AS tipo,
  l.parc_ini + ${INDICE('m.mes')} - ${INDICE('l.inicio')} AS parcela
FROM v_mes m
JOIN lancamento l ON m.mes >= l.inicio AND (l.fim IS NULL OR m.mes <= l.fim)
JOIN conta c ON c.id = l.conta_id
JOIN categoria k ON k.id = l.categoria_id
LEFT JOIN quantidade q ON q.lancamento_id = l.id AND q.mes = m.mes
WHERE l.recorrente
   OR (l.parc_total IS NULL AND m.mes = l.inicio)
   OR l.parc_ini + ${INDICE('m.mes')} - ${INDICE('l.inicio')} <= l.parc_total;
`];
