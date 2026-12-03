<p align="center">
  <img src="public/icons/logo.svg" width="88" alt="Ícone do Tômpero: colher de pau formando a letra T">
</p>

<h1 align="center">Tômpero</h1>

<p align="center">
  Caderno de receitas que calcula as porções e monta a lista de compras.<br>
  <a href="https://gulaaleff.github.io/tompero/"><strong>Abrir o app → gulaaleff.github.io/tompero</strong></a>
</p>

---

## O que é

O Tômpero junta num só lugar as receitas que você já fez, as que quer fazer e as compras para cozinhar. Você informa quantas pessoas vão comer e se é uma refeição ou uma festa, e o app ajusta as quantidades e gera a lista do mercado. Para um evento com vários pratos, a lista sai consolidada: a cebola do vinagrete e a da farofa viram um item só.

Funciona no navegador e pode ser instalado no celular como aplicativo, inclusive sem internet para o que já está salvo.

## O que dá para fazer

| Área | Para quê |
| --- | --- |
| **Explorar** | Encontrar receitas por tipo de prato, país ou ingrediente. Busca primeiro na base do app e, se não achar, no TheMealDB, já traduzindo e convertendo as medidas. |
| **Caderno** | Guardar receitas, marcar "já fiz" com nota e observações, editar tudo e cadastrar receitas próprias. |
| **Favoritos** | Organizar as favoritas em coleções (Natal, Churrasco, Rápidas…). |
| **Ficha da receita** | Fotos próprias (ou uma foto de exemplo com crédito), modo cozinhar passo a passo com a tela sempre ligada. |
| **Porções** | Recalcular a receita para o número de adultos e crianças, considerando o tipo de refeição. |
| **Banquete** | Montar o cardápio de um evento e gerar uma lista de compras única. |
| **Feira** | Lista agrupada por seção do mercado, com itens marcados e "já tenho em casa". |
| **Compartilhar** | Enviar receita ou lista como texto para o WhatsApp ou por link, que abre sem precisar de conta. |
| **Conta** | Entrar com o e-mail, sem senha, e ver o mesmo caderno em qualquer aparelho. |

## Como as porções são calculadas

```
fator = (adultos + 0,5 × crianças) × fator de contexto ÷ rendimento da receita
```

O fator de contexto diminui a porção quando o prato divide a mesa com outras comidas:

| Contexto | Principal | Acompanhamento | Entrada | Sobremesa | Petisco |
| --- | --- | --- | --- | --- | --- |
| Só este prato | 1,0 | 1,0 | 1,0 | 1,0 | 1,0 |
| Com acompanhamentos | 0,8 | 0,5 | 0,4 | 1,0 | 0,5 |
| Festa com 1 a 3 outras comidas | 0,6 | 0,4 | 0,3 | 0,6 | 0,5 |
| Festa com 4 ou mais | 0,4 | 0,3 | 0,25 | 0,5 | 0,35 |

Todos os valores podem ser ajustados no app (Perfil › Ajustes de porções). Na lista de compras, itens contados (ovos, latas) são arredondados para cima, gramas e mililitros vão para múltiplos de 10, e volume nunca é convertido em peso.

**Exemplo:** moqueca que rende 4 porções, para 12 adultos e 4 crianças, numa festa com mais 3 pratos → (12 + 0,5 × 4) × 0,6 ÷ 4 = **2,1**. Um quilo de peixe vira 2,1 kg.

## De onde vêm as receitas

1. **Seu caderno**
2. **Base do Tômpero:** receitas escritas para o projeto, em português, com medidas já em gramas e mililitros
3. **[TheMealDB](https://www.themealdb.com/):** só quando nada é encontrado nas anteriores. A receita é traduzida (via [MyMemory](https://mymemory.translated.net/)), as medidas são convertidas, e ela passa a fazer parte da base para a próxima busca.

Sem foto própria, a receita mostra uma foto do [Wikimedia Commons](https://commons.wikimedia.org/) com o crédito do autor.

## Privacidade

- Cada conta só enxerga os próprios dados (regras de acesso por linha no banco).
- Links compartilhados são só de leitura e podem ser desativados no Perfil.
- Não há rastreamento nem análise de uso.
- Dá para exportar um backup completo e excluir a conta com todos os dados.

## Tecnologia

| Parte | Escolha |
| --- | --- |
| Interface | [Preact](https://preactjs.com/) + TypeScript, empacotado com [Vite](https://vite.dev/) |
| Dados no aparelho | IndexedDB com [Dexie](https://dexie.org/), para funcionar offline |
| Conta, banco e fotos | [Supabase](https://supabase.com/) (plano gratuito) |
| Instalação e offline | Service worker com [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) |
| Publicação | GitHub Actions → [GitHub Pages](https://gulaaleff.github.io/tompero/) |
| Testes | [Vitest](https://vitest.dev/), cobrindo o cálculo de porções e o conversor de medidas |

## Rodar no computador

Precisa do Node.js 22.

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # testes
npm run build   # versão de produção em dist/
```

Por padrão o app usa o projeto Supabase do Tômpero. Para apontar para outro projeto, copie `.env.example` para `.env.local` e preencha a URL e a chave pública. Para rodar só com dados locais, use `VITE_SEM_NUVEM=1`.

## Publicação

Cada push na branch `main` roda os testes, gera a versão de produção e publica no GitHub Pages (`.github/workflows/deploy.yml`).

**Para montar um ambiente novo do zero:**

1. Crie um projeto no Supabase e rode `supabase/schema.sql` no SQL Editor.
2. Em *Authentication › URL Configuration*, coloque o endereço do site em *Site URL* e em *Redirect URLs* (com `**` no fim).
3. No GitHub, em *Settings › Pages*, escolha a origem *GitHub Actions*.
4. Se usar outro projeto Supabase, crie as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em *Settings › Secrets and variables › Actions › Variables*.

O login usa o link de acesso que o Supabase envia por e-mail. Com um servidor de e-mail próprio (SMTP), dá para incluir `{{ .Token }}` no modelo *Magic link or OTP*, e o app passa a aceitar também o código.

## Estrutura

```
src/
  lib/porcoes.ts      cálculo de porções, arredondamento, conversão e lista consolidada
  lib/medidas.ts      conversão de medidas do TheMealDB (cup, tbsp, oz…) para métrico
  lib/catalogo.ts     busca em camadas, importação e foto de exemplo
  lib/sync.ts         sincronização entre o aparelho e o Supabase
  screens/            telas do app
public/data/receitas.json   base de receitas do Tômpero
supabase/schema.sql         tabelas, regras de acesso e armazenamento de fotos
```

## Créditos

- Receitas importadas: [TheMealDB](https://www.themealdb.com/), com link para a fonte em cada receita.
- Fotos de exemplo: [Wikimedia Commons](https://commons.wikimedia.org/), com autor e licença na própria foto.
- O nome brinca com o jeito do chef Érick Jacquin falar "tempero". O projeto não tem relação com ele nem com o MasterChef.
