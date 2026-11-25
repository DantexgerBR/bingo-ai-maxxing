# Bingo AI Maxxing 2027 · Twygo — handoff para a Vercel

Sorteio eletrônico de bingo (75 bolas) para o evento interno da Twygo, com a identidade visual do tema **AI MAXXING 2027**. A página nasceu como um artefato no Claude e foi convertida aqui num site estático com uma função de servidor, pronto para publicar na Vercel.

---

## 1. O que o site faz

| Recurso | Como funciona |
|---|---|
| **Sorteio** | Bola de 1 a 75 (B 1–15 · I 16–30 · N 31–45 · G 46–60 · O 61–75), sem repetição, com `crypto.getRandomValues`. Botão **Sortear número** ou tecla **Espaço**. |
| **Painel B-I-N-G-O** | Mostra todos os números; os sorteados ficam roxos e o último fica em destaque neon. |
| **Narração por voz** | Fala cada número com a letra antes, duas vezes: "Gê, 52 … Gê, cinco, dois". Usa a voz pt-BR do navegador (`speechSynthesis`). |
| **Narrador sarcástico** | Comentários bem-humorados aleatórios, anúncio de rodada ("Boa sorte a todos os **Tuiguers**!") e parabéns ao vencedor. Pode ser desligado. |
| **Repetir a fala** | Botão ou tecla **R**: repete a última fala do jogo. |
| **Alguém gritou BINGO!** | Botão verde ou tecla **B**: pede o nome do vencedor e abre a comemoração (confete, Sophia festejando, fala do narrador). Conferir a cartela é opcional. |
| **Conferir cartela** | Digita os números da cartela, ou **tira/envia uma foto** e a IA lê os números (ver seção 4). |
| **Rodadas e vencedores** | Contador de rodadas, lista de vencedores com o número de bolas, botões **Reiniciar rodada** e **Zerar evento**, os dois com confirmação. |
| **Tela cheia, efeitos sonoros** | Para projetar no telão. |

**Onde ficam os dados:** os números sorteados, a rodada e os vencedores ficam no `localStorage` **do navegador de quem conduz o sorteio**. Não existe banco de dados. Quem abrir o site em outro computador vê o painel vazio. É de propósito, porque o sorteio é conduzido por uma pessoa só, no telão.

---

## 2. Estrutura dos arquivos

```
bingo-ai-maxxing/
├── index.html            # a página inteira (HTML + CSS + JS, sem build)
├── assets/
│   ├── icones/           # 35 ícones 3D do kit AI MAXXING (PNG transparente)
│   └── marca/            # logo Twygo roxo e a Sophia (festejando, investigando, gamificação)
├── api/
│   └── ler-cartela.js    # função da Vercel: lê a foto da cartela com a OpenAI
├── package.json          # sem dependências (a função usa fetch)
├── vercel.json           # dá até 60 s para a função responder
└── .gitignore
```

Não há framework nem etapa de build: a Vercel serve o `index.html` e os `assets` como estáticos e transforma `api/ler-cartela.js` numa função serverless.

**Fontes:** Baloo 2 e Roboto, as fontes da marca, carregadas do Google Fonts.

---

## 3. Publicar na Vercel

### Opção A: pelo GitHub (recomendado)
1. Crie um repositório e suba **o conteúdo desta pasta**: o `index.html` fica na raiz.
2. Na Vercel: **Add New… → Project → Import** o repositório.
3. Em **Framework Preset**, escolha **Other**. Deixe Build Command e Output Directory vazios.
4. Em **Environment Variables**, adicione `OPENAI_API_KEY` (ver seção 4).
5. **Deploy.**

### Opção B: pela linha de comando
```bash
npm i -g vercel
```
```bash
vercel
```
```bash
vercel env add OPENAI_API_KEY production
```
```bash
vercel --prod
```

### Testar localmente
```bash
npm install
```
```bash
vercel dev
```
Abra `http://localhost:3000`. Sem a chave da API, tudo funciona, exceto a leitura por foto.

---

## 4. Leitura da cartela por foto (OpenAI)

A leitura por foto usa a **API da OpenAI** com uma chave guardada só na Vercel:

- O navegador reduz a foto (no máximo 1600 px, JPEG) e envia para `POST /api/ler-cartela`.
- A função chama a Responses API (`gpt-5-mini` por padrão; dá para trocar com `OPENAI_MODEL`) e devolve `{ numbers, readable, note }`.
- O **prompt fica no servidor**: o navegador manda só a imagem, então o endereço não serve de "ChatGPT grátis" com a chave da empresa.

**O que é preciso:**
1. Uma chave em https://platform.openai.com/api-keys, de preferência num projeto com limite de gasto. (O login do Codex/ChatGPT **não** serve: precisa ser uma chave de API.)
2. A variável `OPENAI_API_KEY` na Vercel (Production e, se quiser, Preview). Opcional: `OPENAI_MODEL`.
3. Depois de adicionar a variável, faça um novo deploy (`vercel --prod`).

**Sem chave configurada:** os botões de foto **somem sozinhos** (`GET /api/ler-cartela` responde `{ ok: false }`) e a conferência digitando continua funcionando.

**Segurança (opcional):** a função é pública. Para restringir, ative **Deployment Protection** no projeto.

---

## 5. Pontos de personalização (no `index.html`)

| O quê | Onde procurar |
|---|---|
| Falas do narrador (abertura, rodadas, piadas, vencedor, reinício) | objeto `LINES` (busque por `const LINES`) |
| Regra das falas | cada fala tem a condição em que pode ser dita: `needs: "prevWinner"` só se a rodada anterior teve vencedor, `min: 20` só a partir de 20 bolas. **Mantenha essa regra:** o narrador nunca afirma algo que o estado do jogo não confirma (por exemplo, falar em "rodada anterior" na rodada 1). |
| Pronúncia de "Twygeers" | a voz usa a grafia fonética **"Tuiguers"** dentro de `LINES`. O texto na tela continua "Twygeers". |
| Como o número é falado | função `callFor(n)` |
| Cores e fontes | variáveis CSS em `:root` (roxo `#9349DE`, azul escuro `#1F2041`, lilás `#ECE7F6`, neon `#B45CFF`) |
| Ícones flutuantes | blocos `.constellation` (topo), `.ground` (rodapé), `.scatter` (laterais, só em telas ≥ 1560 px), `.sticker` (cantos dos cartões) |
| Prompt da leitura por foto | `PROMPT` em `api/ler-cartela.js` |

---

## 6. Limitações conhecidas

- **Voz:** depende das vozes instaladas no navegador. Chrome e Edge no Windows têm boas vozes pt-BR. Áudio e voz só começam **depois do primeiro clique** na página, por regra dos navegadores.
- **Animações:** se o sistema estiver com "reduzir movimento" ativado, os ícones e o confete ficam parados (`prefers-reduced-motion`).
- **Estado local:** recarregar a página mantém a rodada; trocar de computador ou navegador, não.
- **Câmera:** "Tirar foto da cartela" abre a câmera traseira no celular (`capture="environment"`). No computador, abre o seletor de arquivos.

---

## 7. Checklist antes do evento

- [ ] Site publicado e abrindo no computador que vai para o telão.
- [ ] Clicar em **Sortear número** uma vez e conferir o volume e a voz.
- [ ] **Zerar evento** para apagar os testes e voltar à rodada 1.
- [ ] Testar uma foto de cartela impressa, se a chave da API estiver configurada.
- [ ] **Tela cheia** ativada.

---

**Materiais relacionados (não fazem parte do site):** as cartelas impressas (40 unidades, A5 com sangria) e as tags "Bingo Twygeers" foram geradas à parte para a gráfica. Os números das cartelas impressas seguem a mesma regra de colunas do sorteio.
