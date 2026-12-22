import { describe, expect, it, vi } from "vitest";
import { copiarImagemMensagem, validarArquivoImagem } from "@/lib/mensagem-imagem";

describe("imagem da mensagem", () => {
  it("aceita PNG, JPG e WebP de até 5 MB", () => {
    for (const type of ["image/png", "image/jpeg", "image/webp"]) {
      expect(() => validarArquivoImagem({ type, size: 5 * 1024 * 1024 })).not.toThrow();
    }
  });
  it("recusa arquivos que não são imagens e imagens acima de 5 MB", () => {
    expect(() => validarArquivoImagem({ type: "image/svg+xml", size: 10 })).toThrow("PNG, JPG ou WebP");
    expect(() => validarArquivoImagem({ type: "image/png", size: 5 * 1024 * 1024 + 1 })).toThrow("5 MB");
  });
  it("copia a imagem como PNG, sem substituir silenciosamente por texto", async () => {
    const write = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("ClipboardItem", class { constructor(public dados: Record<string, Blob>) {} });
    const anterior = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { write } });
    try {
      const blob = new Blob(["png"], { type: "image/png" });
      await copiarImagemMensagem({ blob, url: "blob:imagem", largura: 1, altura: 1 });
      expect(write).toHaveBeenCalledTimes(1);
      expect(write.mock.calls[0]?.[0][0].dados["image/png"]).toBe(blob);
    } finally {
      vi.unstubAllGlobals();
      if (anterior) Object.defineProperty(navigator, "clipboard", anterior);
      else Reflect.deleteProperty(navigator, "clipboard");
    }
  });
});