import { TEAMS_EMAILS } from "@/lib/teams-links";

export interface ContatoTeams {
  nome: string;
  email: string;
}

const normalizar = (valor: string) =>
  valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().replace(/\s+/g, " ").toUpperCase();

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Reúne a base fixa e os cadastros manuais deste navegador. A base fixa tem prioridade. */
export function listarContatosTeams(): ContatoTeams[] {
  const contatos = new Map<string, ContatoTeams>();

  for (const [nome, email] of Object.entries(TEAMS_EMAILS)) {
    const chave = normalizar(nome);
    if (EMAIL_RE.test(email)) contatos.set(chave, { nome: nome.trim(), email: email.trim().toLowerCase() });
  }

  if (typeof window !== "undefined") {
    try {
      const manuais: unknown = JSON.parse(window.localStorage.getItem("teams-manual-v1") || "{}");
      if (manuais && typeof manuais === "object" && !Array.isArray(manuais)) {
        for (const [nome, valor] of Object.entries(manuais)) {
          if (typeof valor !== "string" || !EMAIL_RE.test(valor.trim())) continue;
          const chave = normalizar(nome);
          if (!contatos.has(chave)) {
            // O cadastro manual antigo armazena o nome normalizado como chave.
            contatos.set(chave, { nome: nome.trim(), email: valor.trim().toLowerCase() });
          }
        }
      }
    } catch {
      // Um cadastro manual corrompido não deve impedir a exportação da base fixa.
    }
  }

  return [...contatos.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

/** CSV com BOM e separador ; para abrir corretamente no Excel em pt-BR. */
export function gerarCsvContatosTeams(contatos = listarContatosTeams()): string {
  const escapar = (valor: string) => `"${valor.replace(/"/g, '""')}"`;
  const linhas = [
    ["Nome do gestor", "E-mail do Teams"].map(escapar).join(";"),
    ...contatos.map(({ nome, email }) => [nome, email].map(escapar).join(";")),
  ];
  return "\uFEFF" + linhas.join("\r\n");
}

export function baixarContatosTeams(): number {
  const contatos = listarContatosTeams();
  const arquivo = new Blob([gerarCsvContatosTeams(contatos)], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(arquivo);
  const link = document.createElement("a");
  link.href = url;
  link.download = "contatos-teams-gestores.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return contatos.length;
}
