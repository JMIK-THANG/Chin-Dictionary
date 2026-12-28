export function shouldPlay(lastLeft, now) {
  const away = now - Number(lastLeft);
  return !lastLeft || !Number.isFinite(away) || away < 0 || away >= 20 * 60 * 1000;
}
