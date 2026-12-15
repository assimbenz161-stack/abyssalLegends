export type BoardAnimSide = 'player' | 'enemy';

export function slotAnimKey(side: BoardAnimSide, slot: number): string {
  return `${side}:${slot}`;
}

export function setSlotAnimValue<T>(
  map: Record<string, T>,
  side: BoardAnimSide,
  slot: number,
  value: T
): Record<string, T> {
  return {
    ...map,
    [slotAnimKey(side, slot)]: value,
  };
}

export function clearSlotAnimIfMatch<T>(
  map: Record<string, T>,
  side: BoardAnimSide,
  slot: number,
  expected: T,
  getToken?: (value: T) => unknown
): Record<string, T> {
  const key = slotAnimKey(side, slot);
  const current = map[key];
  if (current === undefined) return map;
  const currentToken = getToken ? getToken(current) : current;
  const expectedToken = getToken ? getToken(expected) : expected;
  if (currentToken !== expectedToken) return map;
  const next = { ...map };
  delete next[key];
  return next;
}

export function hasSideActiveSlotAnim<T>(
  map: Record<string, T>,
  side: BoardAnimSide
): boolean {
  const prefix = `${side}:`;
  for (const key in map) {
    if (key.startsWith(prefix)) return true;
  }
  return false;
}
