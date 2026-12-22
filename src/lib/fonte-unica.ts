/** Mantém o último envio, inclusive ao ler bases antigas com vários arquivos. */
export function fonteUnica<T>(fontes: readonly T[]): T[] {
  return fontes.slice(-1);
}