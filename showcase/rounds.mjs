export function planRound(templates, budget, round) {
  if (
    !Number.isSafeInteger(budget) ||
    budget < 1 ||
    budget > 10000 ||
    templates.length < 2 ||
    templates.length > 10 ||
    new Set(templates.map((x) => x.id)).size !== templates.length
  )
    throw Error(
      "Choose 2 to 10 different projects and a whole budget up to 10,000.",
    );
  let total = 0;
  const items = templates.map((x) => {
    if (
      x.status !== "open" ||
      x.round ||
      ![x.goal, x.bonus].every(
        (n) => Number.isSafeInteger(n) && n > 0 && n <= 1000,
      )
    )
      throw Error("Choose approved projects with valid terms.");
    total += x.bonus;
    return { ...x, round, id: crypto.randomUUID() };
  });
  if (total > budget) throw Error("Increase the budget or remove a project.");
  return items;
}
export async function prepareRound(items, engine) {
  const ready = [];
  for (const item of items) {
    const m = await engine(item);
    const state = await m.state();
    if (
      Number(state.escrow) !== item.bonus ||
      state.paid ||
      Number(state.total) !== 0
    )
      throw Error("Escrow check failed.");
    ready.push({ item, m, state });
  }
  return ready;
}
