// Forms turn away bots two ways: a hidden box got filled, or the form was sent in a blink. They say
// so (422) instead of pretending it worked: a real person who trips one just presses send again.
export const TRY_AGAIN_STATUS = 422;

export function looksLikeBot(trap: unknown, elapsedMs: unknown, minMs: number): Response | null {
  const filled = typeof trap === 'string' && trap.trim() !== '';
  const rushed = typeof elapsedMs === 'number' && elapsedMs < minMs;
  if (!filled && !rushed) return null;
  return Response.json({ error: 'That didn’t go through. Press send one more time.' }, { status: TRY_AGAIN_STATUS });
}
