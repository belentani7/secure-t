import { timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";
import type { Db } from "./db.ts";
import { sameOrigin, userFromRequest } from "./auth.ts";
import { CAMPUS_PROGRAMS } from "../client/src/data/campus.generated.ts";

const contexts: Record<string, string[]> = {
  cybersecurity: CAMPUS_PROGRAMS.map(p => p.slug),
  "defensive-security": ["ciber-defensiva"],
  "responsible-ai": ["ia-aplicada-segura"],
  governance: ["gobernanza-compliance"],
};
const normalize = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const stop = new Set("que cual como por para una uno los las del con esta este esto what which how the with from about and for you your sobre quero como uma dos das".split(" "));
function words(value: string) {
  return [...new Set(normalize(value).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !stop.has(w)))];
}
const labels = {
  es: {match:"Material del currículo relacionado:", none:"No encontré una coincidencia específica. Puedes empezar por este contenido del currículo; no es una respuesta verificada a tu pregunta.", next:"Después de leerlo, escribe una hipótesis y explica qué evidencia la respalda."},
  en: {match:"Related curriculum material (Spanish):", none:"No specific match was found. This is a starting point in the Spanish curriculum, not a verified answer to your question.", next:"After reading, write a hypothesis and explain the evidence supporting it."},
  pt: {match:"Material relacionado do currículo (em espanhol):", none:"Não encontrei uma correspondência específica. Este conteúdo do currículo em espanhol é um ponto de partida, não uma resposta verificada à sua pergunta.", next:"Depois de ler, escreva uma hipótese e explique quais evidências a sustentam."},
};
type Language = keyof typeof labels;

export function curriculumGuide(message: string, context: string, lang: Language) {
  const tokens = words(message);
  const candidates = CAMPUS_PROGRAMS.filter(p => contexts[context]?.includes(p.slug)).flatMap(p =>
    p.weeks.map(w => {
      const text = normalize(w.title + " " + w.objective + " " + p.title);
      return { program: p.title, title: w.title, objective: w.objective, href: "/" + w.href,
        score: tokens.reduce((sum, token) => sum + (text.includes(token) ? 1 : 0), 0) };
    }));
  const best = candidates.sort((a,b) => b.score - a.score)[0];
  if (!best) return null;
  const copy = labels[lang];
  return {reply: [best.score > 0 ? copy.match : copy.none, best.program + " — " + best.title, best.objective, copy.next].join("\n\n"),
    engine: "curriculum-guide", source: {title: best.title, href: best.href}, matched: best.score > 0 };
}

export function createTutor(db: Db) {
  const limits = new Map<string, {count:number; until:number}>();
  let modelBusy = false;
  return async (req: Request, res: Response) => {
    if (!sameOrigin(req) || req.get("sec-fetch-site") === "cross-site") {
      return res.status(403).json({error:"Cross-site request blocked"});
    }
    const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
    const context = req.body?.context ?? "cybersecurity";
    const lang: Language = req.body?.lang === "pt" ? "pt" : req.body?.lang === "en" ? "en" : "es";
    if (!message || message.length > 2000 || typeof context !== "string" || !Object.hasOwn(contexts, context)) {
      return res.status(400).json({error:"Invalid message or curriculum context"});
    }
    const now = Date.now();
    for (const [key,value] of limits) if (value.until <= now) limits.delete(key);
    const ip = req.ip ?? "unknown";
    let rate = limits.get(ip);
    if (!rate) {
      if (limits.size >= 10000) return res.status(429).json({error:"Too many requests"});
      rate = {count:0,until:now+60000}; limits.set(ip,rate);
    }
    if (++rate.count > 20) return res.status(429).json({error:"Too many requests"});

    // Default mode sends nothing to any model. Only an authenticated user or
    // the configured server key can access explicitly enabled local inference.
    const guide = curriculumGuide(message,context,lang);
    if (!guide) return res.status(503).json({error:"Curriculum unavailable"});
    const secret = process.env.SECURE_T_TUTOR_API_KEY;
    const candidate = Buffer.from(req.get("x-secure-t-key") || "");
    const actual = Buffer.from(secret || "");
    const keyValid = actual.length > 0 && candidate.length === actual.length && timingSafeEqual(candidate, actual);
    if (process.env.SECURE_T_TUTOR_ENABLE_OLLAMA !== "1" || (!keyValid && !userFromRequest(db,req))) {
      return res.json(guide);
    }
    let base: URL;
    try {
      base = new URL(process.env.OLLAMA_URL || "http://127.0.0.1:11434");
      if (base.protocol !== "http:" || !["127.0.0.1","localhost","[::1]"].includes(base.hostname) || base.username || base.password || base.pathname !== "/" || base.search || base.hash) throw new Error("Non-local endpoint");
    } catch { return res.json({...guide, modelUnavailable:true}); }
    if (modelBusy) return res.json({...guide, modelUnavailable:true});
    modelBusy = true;
    try {
      const response = await fetch(new URL("/api/chat",base), {
        method:"POST", headers:{"Content-Type":"application/json"}, redirect:"error",
        body: JSON.stringify({model:process.env.OLLAMA_MODEL || "llama3.2:3b", stream:false,
          options:{num_predict:400}, messages:[
            {role:"system",content:"You are a defensive cybersecurity study mentor. Use only authorized practice. Distinguish evidence and uncertainty. Never claim official certification. Respond in "+lang+". Curriculum excerpt: "+guide.reply},
            {role:"user",content:message}]}),
        signal:AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error("Model unavailable");
      const data = await response.json() as {message?:{content?:unknown}};
      if (typeof data.message?.content !== "string" || !data.message.content.trim()) throw new Error("Empty model response");
      return res.json({reply:data.message.content,engine:"ollama-local",source:guide.source});
    } catch { return res.json({...guide,modelUnavailable:true}); }
    finally { modelBusy = false; }
  };
}
