export const rewards = [10, 10, 20, 30];
export const minutes = [0, 5, 15, 30];
export const inventory = {
  hat: [
    ['auto', 0],
    ['none', 0],
    ['snow', 0],
    ['specs', 10],
    ['crown', 70],
    ['helmet', 40],
    ['berry', 30],
    ['magic', 90],
    ['beats', 50],
    ['frog', 40],
    ['bow', 20],
    ['sailor', 60],
  ],
  fur: [
    ['orange', 0],
    ['blue', 20],
    ['rose', 30],
    ['mint', 20],
    ['grape', 30],
    ['mocha', 20],
    ['lemon', 10],
    ['ink', 40],
  ],
  world: [
    ['', 0],
    ['stars', 20],
    ['candy', 20],
    ['pixel', 30],
    ['sea', 40],
    ['neon', 60],
    ['sakura', 50],
    ['oled', 0],
    ['cherry', 40],
    ['cloud', 30],
    ['field', 50],
    ['orbit', 80],
  ],
};
export function progress(ctx) {
  const today = ctx.day();
  const ms = ctx.get('week', []).reduce((total, item) => total + (item.day === today ? item.ms : 0), 0);
  const wallet = ctx.get('wardrobe', { balance: 0, owned: [], claimed: [] });
  if (wallet.date !== today) {
    wallet.date = today;
    wallet.claimed = [];
  }
  return { wallet, ms, available: minutes.map((n, i) => ms >= 60000 * n && !wallet.claimed.includes(i)) };
}
export function transact(ctx, action) {
  const { wallet, available } = progress(ctx);
  if (action.day !== wallet.date) return false;
  if (action.task !== undefined) {
    if (!available[action.task]) return false;
    wallet.claimed.push(action.task);
    wallet.balance += rewards[action.task];
  } else {
    const [value, price] = inventory[action.group][action.index];
    if (price && !wallet.owned.includes(value)) {
      if (wallet.balance < price) return false;
      wallet.balance -= price;
      wallet.owned.push(value);
    }
  }
  if (!ctx.put('wardrobe', wallet)) throw Error('Storage unavailable');
  return true;
}
