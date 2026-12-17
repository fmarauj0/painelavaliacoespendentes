import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

export function ErroRota({ reset }: ErrorComponentProps) {
  const router = useRouter();

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 text-foreground">
      <div className="max-w-md text-center">
        <h1 className="font-display text-2xl font-bold">Não foi possível carregar o painel</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          A lista de contatos não respondeu. Verifique sua conexão e tente novamente.
        </p>
        <button
          type="button"
          onClick={async () => {
            await router.invalidate({ sync: true });
            reset();
          }}
          className="glass-btn mt-6 inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground"
        >
          Tentar novamente
        </button>
      </div>
    </main>
  );
}

export function PaginaNaoEncontrada() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 text-foreground">
      <div className="text-center">
        <h1 className="font-display text-2xl font-bold">Página não encontrada</h1>
        <Link to="/" className="mt-5 inline-flex text-sm font-semibold text-primary hover:underline">
          Voltar ao painel
        </Link>
      </div>
    </main>
  );
}
