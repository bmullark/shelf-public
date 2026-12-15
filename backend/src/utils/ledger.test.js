const { splitEqual, checkExactSplit, netBalances, simplifyDebts } = require('./ledger');

describe('splitEqual', () => {
  it('splits evenly when it can', () => {
    expect(splitEqual(900, ['b', 'a', 'c'])).toEqual([
      { user: 'b', owed: 300 },
      { user: 'a', owed: 300 },
      { user: 'c', owed: 300 },
    ]);
  });

  it('gives the leftover cents to the lowest ids and always sums to the total', () => {
    const split = splitEqual(1000, ['c', 'a', 'b']);
    expect(split.find((p) => p.user === 'a').owed).toBe(334);
    expect(split.find((p) => p.user === 'c').owed).toBe(333);
    expect(split.reduce((n, p) => n + p.owed, 0)).toBe(1000);
  });

  it('ignores duplicates and rejects an empty split', () => {
    expect(splitEqual(10, ['a', 'a'])).toEqual([{ user: 'a', owed: 10 }]);
    expect(() => splitEqual(10, [])).toThrow();
  });
});

describe('checkExactSplit', () => {
  it('accepts shares that sum to the total', () => {
    expect(checkExactSplit(500, [{ user: 'a', owed: 200 }, { user: 'b', owed: 300 }])).toBeNull();
  });

  it('rejects a wrong sum, fractions and repeats', () => {
    expect(checkExactSplit(500, [{ user: 'a', owed: 200 }])).toMatch(/add up/);
    expect(checkExactSplit(500, [{ user: 'a', owed: 499.5 }, { user: 'b', owed: 0.5 }])).toMatch(/whole/);
    expect(checkExactSplit(500, [{ user: 'a', owed: 250 }, { user: 'a', owed: 250 }])).toMatch(/once/);
  });
});

describe('balances', () => {
  const expenses = [
    { paidBy: 'leo', amount: 9000, participants: splitEqual(9000, ['leo', 'ana', 'tom']) },
    { paidBy: 'ana', amount: 3000, participants: splitEqual(3000, ['leo', 'ana', 'tom']) },
  ];

  it('nets what each person paid against what they owe, settlements included', () => {
    const net = netBalances(expenses, [{ from: 'tom', to: 'leo', amount: 1000 }]);
    expect(Object.fromEntries(net)).toEqual({ leo: 4000, ana: -1000, tom: -3000 });
    expect([...net.values()].reduce((a, b) => a + b, 0)).toBe(0);
  });

  it('suggests transfers that clear every balance', () => {
    const transfers = simplifyDebts(netBalances(expenses, []));
    expect(transfers).toEqual([
      { from: 'tom', to: 'leo', amount: 4000 },
      { from: 'ana', to: 'leo', amount: 1000 },
    ]);
  });

  it('needs no transfers once everyone is square', () => {
    const net = netBalances(expenses, [
      { from: 'tom', to: 'leo', amount: 4000 },
      { from: 'ana', to: 'leo', amount: 1000 },
    ]);
    expect(simplifyDebts(net)).toEqual([]);
  });
});
