// Função da Vercel: lê os números de uma foto de cartela de bingo usando a API da OpenAI.
// O prompt fica aqui no servidor (o navegador só manda a imagem), para a chave
// da API não virar um "ChatGPT grátis" para quem descobrir o endereço.
// Variáveis de ambiente: OPENAI_API_KEY (obrigatória) e OPENAI_MODEL (opcional).

const MODEL = process.env.OPENAI_MODEL || "gpt-5-mini";

const PROMPT =
  "A imagem é a foto de UMA cartela de bingo de 75 bolas (colunas B 1-15, I 16-30, N 31-45, G 46-60, O 61-75). " +
  "Leia todos os números impressos ou escritos na cartela. O quadrado do centro é a casa livre " +
  "(pode ter a marca AI MAXXING 2027, LIVRE/FREE ou um logo): ignore-o. " +
  "Ignore números que não sejam da cartela (como o número da cartela no canto, datas ou preços). " +
  "Se houver mais de uma cartela, leia só a mais visível e avise. " +
  'Responda somente com JSON neste formato: {"numbers":[4,12,33], "readable": true, "note": "aviso curto em português ou vazio"}. ' +
  'Se não der para ler, use "readable": false e explique em "note".';

const MEDIA_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_BASE64 = 3_500_000; // ~2,6 MB de imagem; o navegador já reduz a foto antes de enviar

export default async function handler(req, res) {
  const key = process.env.OPENAI_API_KEY;
  if (req.method === "GET") {
    // usado pela página para saber se a leitura por foto está configurada
    return res.status(200).json({ ok: Boolean(key) });
  }
  if (req.method !== "POST") return res.status(405).json({ error: { code: "method_not_allowed" } });
  if (!key) return res.status(503).json({ error: { code: "not_configured" } });

  const { image, mediaType } = req.body || {};
  if (typeof image !== "string" || !image || image.length > MAX_BASE64 || !MEDIA_TYPES.has(mediaType)) {
    return res.status(400).json({ error: { code: "image_rejected" } });
  }

  let upstream;
  try {
    upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(55_000),
      body: JSON.stringify({
        model: MODEL,
        reasoning: { effort: "low" }, // ler ~24 números é tarefa simples; mais rápido e barato
        max_output_tokens: 4000,
        text: { format: { type: "json_object" } },
        input: [
          {
            role: "user",
            content: [
              { type: "input_image", image_url: `data:${mediaType};base64,${image}`, detail: "high" },
              { type: "input_text", text: PROMPT },
            ],
          },
        ],
      }),
    });
  } catch (error) {
    console.error("Falha ao chamar a OpenAI:", error);
    return res.status(502).json({ error: { code: "upstream_error" } });
  }

  const data = await upstream.json().catch(() => null);
  if (!upstream.ok) {
    console.error("OpenAI respondeu", upstream.status, data && data.error);
    if (upstream.status === 429) return res.status(429).json({ error: { code: "rate_limited" } });
    if (upstream.status === 401 || upstream.status === 403) {
      return res.status(503).json({ error: { code: "not_configured" } });
    }
    if (upstream.status === 400) return res.status(400).json({ error: { code: "image_rejected" } });
    return res.status(502).json({ error: { code: "upstream_error" } });
  }

  const parts = (data && Array.isArray(data.output) ? data.output : [])
    .filter((item) => item.type === "message")
    .flatMap((item) => item.content || []);
  if (parts.some((p) => p.type === "refusal")) return res.status(422).json({ error: { code: "refused" } });
  const text = parts
    .filter((p) => p.type === "output_text")
    .map((p) => p.text)
    .join("");

  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return res.status(422).json({ error: { code: "invalid_json" } });
  try {
    return res.status(200).json({ result: JSON.parse(text.slice(start, end + 1)) });
  } catch {
    return res.status(422).json({ error: { code: "invalid_json" } });
  }
}
