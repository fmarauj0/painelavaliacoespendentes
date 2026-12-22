export interface ImagemMensagem {
  blob: Blob;
  url: string;
  largura: number;
  altura: number;
}

export function validarArquivoImagem(arquivo: Pick<File, "type" | "size">) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(arquivo.type)) {
    throw new Error("Escolha uma imagem PNG, JPG ou WebP.");
  }
  if (arquivo.size > 5 * 1024 * 1024) {
    throw new Error("A imagem deve ter no máximo 5 MB.");
  }
}

/** Normaliza a imagem para o formato aceito pela área de transferência. */
export async function prepararImagemMensagem(arquivo: File): Promise<ImagemMensagem> {
  validarArquivoImagem(arquivo);
  const bitmap = await createImageBitmap(arquivo);
  try {
    const escala = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const largura = Math.max(1, Math.round(bitmap.width * escala));
    const altura = Math.max(1, Math.round(bitmap.height * escala));
    const canvas = document.createElement("canvas");
    canvas.width = largura;
    canvas.height = altura;
    const contexto = canvas.getContext("2d");
    if (!contexto) throw new Error("Não foi possível preparar a imagem neste navegador.");
    contexto.drawImage(bitmap, 0, 0, largura, altura);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((resultado) => resultado ? resolve(resultado) : reject(new Error("Não foi possível preparar a imagem.")), "image/png");
    });
    return { blob, url: URL.createObjectURL(blob), largura, altura };
  } finally {
    bitmap.close();
  }
}

export async function copiarImagemMensagem(imagem: ImagemMensagem) {
  if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
    throw new Error("Este navegador não permite copiar imagens. Tente no Chrome ou Edge.");
  }
  await navigator.clipboard.write([new ClipboardItem({ "image/png": imagem.blob })]);
}