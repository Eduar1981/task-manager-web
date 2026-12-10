# ADR-002: SQL directo con mysql2, sin ORM

- Fecha: 2026-12-05   - Estado: Aceptada
- Antes: D-02 en `03-sdd.md`

## Contexto
Para hablar con MySQL desde Node se puede escribir SQL a mano con un driver o usar un ORM que genera el SQL a partir de objetos.

## Decisión
Usar `mysql2/promise` con SQL escrito a mano y consultas preparadas (`pool.execute(sql, [params])`).

## Alternativas descartadas
- **Sequelize / Prisma (ORM):** ahorran código, pero esconden lo que pasa en la base de datos. Primero hay que entender la base y luego abstraerla.

## Consecuencias
- Se practica SQL y la prevención de inyección SQL (RNF-02).
- Todo el SQL vive solo en `src/models/` (RNF-11).
- Los cambios de esquema se manejan con scripts en `database/`.

## Documentos actualizados
`01-ambito.md` §5, `03-sdd.md` §1 y §4.
