import { describe, expect, it } from "vitest";
import { detectarSeparadorCsv, ehFormatoCsvApiConecta, lerLinksConectaDePlanilha } from "@/lib/conecta-links-import";

describe("importação da base do Conecta", () => {
  it("lê o formato do CSV original com nome, matrícula, ID e link", () => {
    const resultado = lerLinksConectaDePlanilha([
      {
        "Ordem": "1",
        "Nome": "João da Silva",
        "Matrícula": "00123",
        "ID do cadastro": "236791",
        "Link": "https://conta.conectamuffato.com.br/registry/general/user/236791",
        "Status": "Encontrado",
      },
    ]);

    expect(resultado.links).toEqual([{
      nome: "João da Silva",
      matricula: "00123",
      url: "https://conta.conectamuffato.com.br/registry/general/user/236791",
    }]);
    expect(resultado.ignoradas).toBe(0);
  });

  it("constrói a URL quando o arquivo contém somente o ID do cadastro", () => {
    const resultado = lerLinksConectaDePlanilha([
      { Nome: "Maria de Souza", "ID do cadastro": "123456" },
    ]);
    expect(resultado.links[0]?.url).toBe("https://conta.conectamuffato.com.br/registry/general/user/123456");
  });

  it("não importa registros não encontrados, homônimos ou erros", () => {
    const resultado = lerLinksConectaDePlanilha([
      { Nome: "Pessoa A", Status: "Não encontrado" },
      { Nome: "Pessoa B", Status: "Homônimo — revisão manual", "ID do cadastro": "222" },
      { Nome: "Pessoa C", Status: "Erro", Link: "https://conta.conectamuffato.com.br/registry/general/user/333" },
    ]);
    expect(resultado.links).toHaveLength(0);
    expect(resultado.ignoradas).toBe(3);
  });

  it("consolida repetidos por nome e matrícula, preservando matrículas diferentes", () => {
    const resultado = lerLinksConectaDePlanilha([
      { Nome: "João da Silva", Matrícula: "001", "ID do cadastro": "100" },
      { Nome: "JOAO DA SILVA", Matrícula: "001", "ID do cadastro": "101" },
      { Nome: "João da Silva", Matrícula: "002", "ID do cadastro": "102" },
    ]);
    expect(resultado.links).toHaveLength(2);
    expect(resultado.links[0]?.url).toContain("/101");
    expect(resultado.duplicadas).toBe(1);
  });

  it("ignora URL externa e registro sem identificação do Conecta", () => {
    const resultado = lerLinksConectaDePlanilha([
      { Nome: "Pessoa A", Link: "https://example.com/registry/general/user/123" },
      { Nome: "Pessoa B", Matrícula: "001" },
    ]);
    expect(resultado.links).toHaveLength(0);
    expect(resultado.ignoradas).toBe(2);
  });
  it("reconhece os cabeçalhos específicos do CSV exportado pela API do Conecta", () => {
    const linhas = [{
      Ordem: "1",
      Nome: "João da Silva",
      Filial: "",
      "Matrícula": "",
      "ID do cadastro": "236791",
      Link: "https://conta.conectamuffato.com.br/registry/general/user/236791",
      Status: "Encontrado",
      Tentativas: "1",
      "Observação": "",
    }];

    expect(ehFormatoCsvApiConecta(linhas)).toBe(true);
    expect(ehFormatoCsvApiConecta([{ Colaborador: "João da Silva", Matrícula: "123" }])).toBe(false);
  });

  it("detecta ponto e vírgula sem contar separadores dentro de campos entre aspas", () => {
    expect(detectarSeparadorCsv('"Ordem";"Nome";"Observação"\\r\\n"1";"João; da Silva";"OK"')).toBe(";");
  });

});
