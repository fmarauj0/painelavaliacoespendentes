import { describe, expect, it, vi } from "vitest";

import { encurtarCom } from "@/lib/share";

const resposta = (corpo: string, ok = true) =>
  new Response(corpo, { status: ok ? 200 : 500 });

const comoFetch = (m: ReturnType<typeof vi.fn>) => m as unknown as typeof fetch;

describe("Encurtador de link do compartilhamento", () => {
  it("devolve o link curto vindo do is.gd", async () => {
    const buscar = vi.fn().mockResolvedValue(
      resposta(JSON.stringify({ shorturl: "https://is.gd/abc" })),
    );
    expect(await encurtarCom("https://x.test/#s=abc", comoFetch(buscar))).toBe("https://is.gd/abc");
  });

  it("cai para o TinyURL quando o is.gd falha", async () => {
    const buscar = vi.fn()
      .mockResolvedValueOnce(resposta("{}", false))
      .mockResolvedValueOnce(resposta("https://tinyurl.com/26jkwbb"));
    expect(await encurtarCom("https://x.test/#s=abc", comoFetch(buscar)))
      .toBe("https://tinyurl.com/26jkwbb");
  });

  it("devolve null quando nenhum encurtador responde", async () => {
    const buscar = vi.fn().mockRejectedValue(new Error("offline"));
    expect(await encurtarCom("https://x.test/#s=abc", comoFetch(buscar))).toBeNull();
  });
});
