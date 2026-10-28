/**
 * Mensagem do Teams para o avaliador, com o primeiro nome substituído e a lista de pendências.
 * O "prazo já está acabando" vai em negrito: o texto HTML é colado com formatação no Teams.
 */
const esc = (s: string) =>
  s.replace(/&/g, "\u0026amp;").replace(/</g, "\u0026lt;").replace(/>/g, "\u0026gt;");

/** Primeiro nome apenas, com somente a primeira letra em maiúscula. */
export function primeiroNome(nomeCompleto: string) {
  const primeiro = nomeCompleto.trim().split(/\s+/)[0] ?? "";
  return primeiro.charAt(0).toUpperCase() + primeiro.slice(1).toLowerCase();
}

export function montarMensagemAvaliador(
  nomeAvaliador: string,
  itens: { colaborador: string }[],
): { texto: string; html: string } {
  const frase = `Tudo bem, ${primeiroNome(nomeAvaliador)}? Estamos correndo com as avaliações de destaque e o prazo já está acabando, essas pessoas fazem parte do seu time ou precisa tirar/incluir alguem?`;
  const lista = itens
    .map((p, i) => `${String(i + 1).padStart(2, "0")}. ${p.colaborador}`)
    .join("\n");

  const texto = `${frase}\n\n${lista}`;

  const listaHtml = itens.map((p) => `<li>${esc(p.colaborador)}</li>`).join("");
  const html = `<p>${esc(frase).replace(
    "prazo já está acabando",
    "<b>prazo já está acabando</b>",
  )}</p><ol>${listaHtml}</ol>`;

  return { texto, html };
}

/** Copia com formatação (negrito) quando o navegador suporta; senão copia texto puro. */
export async function copiarRico(texto: string, html: string) {
  try {
    const item = new ClipboardItem({
      "text/plain": new Blob([texto], { type: "text/plain" }),
      "text/html": new Blob([html], { type: "text/html" }),
    });
    await navigator.clipboard.write([item]);
  } catch {
    await navigator.clipboard.writeText(texto);
  }
}
