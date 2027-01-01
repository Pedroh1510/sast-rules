async function bad(ids: number[]) {
  for (const id of ids) {
    // ruleid: own-query-in-loop
    await this.prisma.serie.findUnique({ where: { id } })
    // ruleid: own-query-in-loop
    await pool.query('SELECT 1 WHERE id = $1', [id])
  }
  // ruleid: own-query-in-loop
  await Promise.all(ids.map((id) => prisma.serie.update({ where: { id }, data: {} })))
}

async function ok(ids: number[]) {
  // ok: own-query-in-loop
  const rows = await prisma.serie.findMany({ where: { id: { in: ids } } })
  for (const row of rows) {
    // ok: own-query-in-loop
    cache.update(row)
  }
}
