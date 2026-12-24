CREATE TABLE public.gestores_nao_cobrar (
  nome_normalizado text PRIMARY KEY,
  nome text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.gestores_nao_cobrar TO anon, authenticated;
GRANT ALL ON public.gestores_nao_cobrar TO service_role;

ALTER TABLE public.gestores_nao_cobrar ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Visitantes podem ler gestores não cobrar"
  ON public.gestores_nao_cobrar FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Visitantes podem marcar gestores não cobrar"
  ON public.gestores_nao_cobrar FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "Visitantes podem atualizar gestores não cobrar"
  ON public.gestores_nao_cobrar FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Visitantes podem remover gestores não cobrar"
  ON public.gestores_nao_cobrar FOR DELETE TO anon, authenticated USING (true);
