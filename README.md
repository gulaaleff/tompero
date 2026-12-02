# Tômpero

Caderno de receitas pessoal, instalável no celular, com calculadora de porções, eventos e lista de compras.

## Rodar no computador

```bash
npm install
npm run dev        # abre em http://localhost:5173
npm test           # testes do motor de porções e do conversor de medidas
npm run build      # gera a versão de produção em dist/
```

Sem o arquivo `.env.local`, o app funciona em modo local: tudo fica guardado no navegador.

## Conta e sincronização (Supabase)

1. Crie um projeto no Supabase (plano gratuito).
2. No **SQL Editor**, rode o conteúdo de `supabase/schema.sql`.
3. Em **Authentication › Sign In / Providers › Email**, deixe o e-mail ativo.
4. O login é pelo link enviado ao e-mail (modelo padrão do Supabase). Se um dia configurar SMTP próprio, inclua `{{ .Token }}` no modelo *Magic link or OTP* para o app aceitar também o código.
5. Em **Authentication › URL Configuration**, coloque o endereço do GitHub Pages em *Site URL* e em *Redirect URLs* (com `**` no fim).
6. Copie *Project URL* e a chave pública (*publishable* ou *anon*) para `.env.local` (veja `.env.example`).

## Publicar no GitHub Pages

> Na pasta do OneDrive, o fluxo de publicação está em `deploy-github-pages.yml`. No repositório ele precisa ficar em `.github/workflows/deploy.yml` (já está assim no zip do código).

1. Suba este repositório no GitHub (branch `main`).
2. Em **Settings › Pages**, escolha *Source: GitHub Actions*.
3. Em **Settings › Secrets and variables › Actions › Variables**, crie `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
4. Cada push na `main` testa, gera e publica.

## Estrutura

| Pasta | Conteúdo |
| --- | --- |
| `src/lib/porcoes.ts` | Fator, arredondamento, conversão, consolidação e seções do mercado (RN-01 a RN-08) |
| `src/lib/medidas.ts` | Conversor de medidas do TheMealDB (cup, tbsp, oz…) para métrico |
| `src/lib/catalogo.ts` | Busca em camadas: base própria → repositório → TheMealDB; foto de exemplo do Wikimedia |
| `src/lib/sync.ts` | Sincronização entre a cópia local (IndexedDB) e o Supabase |
| `src/screens/` | Telas |
| `public/data/receitas.json` | Base de receitas escrita para o projeto |
| `supabase/schema.sql` | Tabelas, regras de acesso e buckets de fotos |
