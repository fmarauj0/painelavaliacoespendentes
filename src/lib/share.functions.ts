import { createServerFn } from "@tanstack/react-start";
import { encurtarCom } from "./share";

// Encurta o link de compartilhamento no servidor: os encurtadores públicos
// (is.gd, TinyURL) não respondem a chamadas diretas do navegador (CORS).
export const encurtarLink = createServerFn({ method: "POST" })
  .inputValidator((input: { url: string }) => input)
  .handler(async ({ data }) => ({ curto: await encurtarCom(data.url) }));
