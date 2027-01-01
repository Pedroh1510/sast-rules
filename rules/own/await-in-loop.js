async function bad(items) {
  for (const item of items) {
    // ruleid: own-await-in-loop
    await send(item)
  }
  let i = 0
  while (i < 3) {
    // ruleid: own-await-in-loop
    const r = await load(i++)
  }
}

async function ok(items) {
  // ok: own-await-in-loop
  await Promise.all(items.map((item) => send(item)))
  for (const item of items) {
    // ok: own-await-in-loop
    console.log(item)
  }
  for (const id of items) {
    // ok: own-await-in-loop
    await prisma.item.update({ where: { id } })
  }
}
