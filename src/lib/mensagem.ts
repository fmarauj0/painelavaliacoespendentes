/**
 * Mensagem do Teams para o avaliador, montada a partir de um modelo editável.
 * Marcadores: {nome} (primeiro nome), {lista} (pendentes numerados), {total}.
 * Texto entre *asteriscos* vira negrito no HTML colado no Teams.
 */
const esc = (s: string) =>
  s.replace(/&/g, "\u0026amp;").replace(/</g, "\u0026lt;").replace(/>/g, "\u0026gt;");

export const MODELO_PADRAO =
  "Tudo bem, {nome}? Estamos correndo com as avaliações de destaque e o *prazo já está acabando*, essas pessoas fazem parte do seu time ou precisa tirar/incluir alguem?\n\n{lista}";

export const MODELO_KEY = "mensagem-modelo-v1";

export function carregarModelo(): string {
  try { return localStorage.getItem(MODELO_KEY) || MODELO_PADRAO; } catch { return MODELO_PADRAO; }
}

/** Primeiro nome apenas, com somente a primeira letra em maiúscula. */
export function primeiroNome(nomeCompleto: string) {
  const primeiro = nomeCompleto.trim().split(/\s+/)[0] ?? "";
  return primeiro.charAt(0).toUpperCase() + primeiro.slice(1).toLowerCase();
}

export function montarMensagemAvaliador(
  nomeAvaliador: string,
  itens: { colaborador: string }[],
  modelo: string = MODELO_PADRAO,
): { texto: string; html: string } {
  const nome = primeiroNome(nomeAvaliador);
  const total = String(itens.length);
  const linhas = itens.map((p, i) => `${String(i + 1).padStart(2, "0")}. ${p.colaborador}`);

  const texto = modelo
    .replace(/\{nome\}/g, nome)
    .replace(/\{total\}/g, total)
    .replace(/\{lista\}/g, linhas.join("\n"))
    .replace(/\*([^*\n]+)\*/g, "$1");

  const html = esc(modelo)
    .replace(/\{nome\}/g, esc(nome))
    .replace(/\{total\}/g, total)
    .replace(/\{lista\}/g, linhas.map(esc).join("<br>"))
    .replace(/\*([^*\n]+)\*/g, "<b>$1</b>")
    .replace(/\n/g, "<br>");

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

import { TEAMS_EMAILS } from "@/lib/teams-links";

export const normalizar = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().replace(/\s+/g, " ").toUpperCase();

const EMAILS_NORM = new Map(Object.entries(TEAMS_EMAILS).map(([n, e]) => [normalizar(n), e]));

export const MANUAL_KEY = "teams-manual-v1";

function lerManuais(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(MANUAL_KEY) || "{}"); } catch { return {}; }
}

/** Aceita um link do Teams (users=...) ou um e-mail direto. */
export function extrairEmailTeams(entrada: string): string | null {
  const t = entrada.trim();
  const m = t.match(/users=([^&\s]+)/);
  try {
    const e = decodeURIComponent(m ? m[1]! : t).split(",")[0]!.trim();
    return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? e.toLowerCase() : null;
  } catch {
    return null;
  }
}

/** Salva o link colado manualmente para o avaliador; devolve o e-mail ou null se inválido. */
export function salvarLinkManual(nome: string, entrada: string): string | null {
  const email = extrairEmailTeams(entrada);
  if (!email) return null;
  const m = lerManuais(); m[normalizar(nome)] = email;
  localStorage.setItem(MANUAL_KEY, JSON.stringify(m));
  return email;
}

export function emailTeams(nome: string, contatos?: ReadonlyMap<string, string>): string | null {
  const n = normalizar(nome);
  if (contatos) return contatos.get(n) ?? null;
  return EMAILS_NORM.get(n) ?? (typeof localStorage !== "undefined" ? lerManuais()[n] : undefined) ?? null;
}

/** Link do Teams que abre a conversa com a mensagem já escrita (sem enviar). */
export function linkTeams(nome: string, texto: string, contatos?: ReadonlyMap<string, string>): string | null {
  const email = emailTeams(nome, contatos);
  if (!email) return null;
  return `https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(email)}&message=${encodeURIComponent(texto)}`;
}

export const WHATS_KEY = "whatsapp-manual-v1";

function lerWhats(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(WHATS_KEY) || "{}"); } catch { return {}; }
}

/** Só dígitos; números brasileiros sem 55 (10 ou 11 dígitos) ganham o código do país. */
export function normalizarWhatsapp(entrada: string): string | null {
  let d = entrada.replace(/\D/g, "").replace(/^0+/, "");
  if (d.length === 10 || d.length === 11) d = "55" + d;
  return d.length >= 12 && d.length <= 15 ? d : null;
}

export function salvarWhatsapp(nome: string, entrada: string): string | null {
  const n = normalizarWhatsapp(entrada);
  if (!n) return null;
  const m = lerWhats(); m[normalizar(nome)] = n;
  localStorage.setItem(WHATS_KEY, JSON.stringify(m));
  return n;
}

export function whatsappDe(nome: string): string | null {
  return typeof localStorage !== "undefined" ? lerWhats()[normalizar(nome)] ?? null : null;
}

export function linkWhatsapp(numero: string, texto: string) {
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}
