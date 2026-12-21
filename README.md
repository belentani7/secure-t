# SECURE-T — Trust & Safety Architecture, Threat Intelligence & Applied Cybersecurity Campus

**Arquitetura & Engenharia Principal:** Pedro Marcos Santos Belentani (`BELENTANI` · 6+ anos em operações globais de Trust & Safety, escalonamento de incidentes críticos, defesa contra desinformação coordenada e segurança aplicada de IA)  
**Produção / Preview:** `https://secure-t.vercel.app` · **Licença:** MIT · **Idiomas suportados:** PT · ES · EN · CA (+ FR, IT, DE, NL, JA)

---

## 1. Problema que Resolve (PT / ES / EN)

- **Português:** Plataformas educacionais de cibersegurança e moderação costumam falhar em dois extremos: ou entregam teoria passiva desconectada de incidentes reais, ou simulam "painéis SOC" puramente decorativos sem rigor probatório. **Secure-T** unifica um campus universitário aberto (4 programas de 20 semanas = 80 semanas de currículo estruturado) com laboratórios **100% determinísticos e offline-first** para **Defesa contra Comportamento Inautêntico Coordenado (CIB / DISARM)**, **Calibração de Triagem de Incidentes (Precisão / Recall / F1 sob os Princípios de Santa Clara & EU DSA)** e **Red-Teaming / Policy Enforcement de LLMs (OWASP LLM Top 10)** — sem telemetria invasiva e sem conexões externas falsas.
- **Español:** Une formación abierta basada en evidencias (ciberseguridad ofensiva, defensa SOC, IA aplicada segura y gobernanza/compliance) con estaciones operativas deterministas en el navegador (`/trust-safety`, `/campus`, `SOC Decision Lab`, `Threat Modeling Studio`) que distinguen estrictamente entre correlación técnica verificable y atribución geopolítica.
- **English:** Bridges academic cybersecurity depth and real-world **Trust & Safety / Integrity Engineering** through deterministic client-side telemetry engines, auditable chain-of-custody workflows, and multi-layer LLM guardrail benchmarking (`Attack Success Rate` vs. `False Refusal Rate`).

---

## 2. Arquitetura Técnica

```mermaid
flowchart TD
    subgraph Curriculum["Currículo Canônico (campus/cursos/*)"]
        C1["ciber-ofensiva (20 semanas)"]
        C2["ciber-defensiva (20 semanas)"]
        C3["ia-aplicada-segura (20 semanas)"]
        C4["gobernanza-compliance (20 semanas)"]
    end

    Gen["scripts/generate-campus-data.mjs"]
    Sync["scripts/sync-campus.mjs"]
    Schema["client/src/data/campus.generated.ts"]

    Curriculum --> Gen --> Schema
    Curriculum --> Sync --> StaticCampus["dist/public/campus/full/*"]

    subgraph ReactApp["Aplicação React 19 + TypeScript (client/src)"]
        Router["App.tsx (Wouter + I18nProvider 9 idiomas)"]
        Home["/ · Portada & Catálogo"]
        Campus["/campus · Leitor Curricular & Progresso Local"]
        TSLab["/trust-safety · Trust & Safety + LLM Red-Team Lab"]
        TSEngine["lib/trust-safety-engine.ts (CIB + Matriz F1 + DLP/Guardrails)"]
    end

    Schema --> Campus
    Router --> Home
    Router --> Campus
    Router --> TSLab
    TSLab --> TSEngine
    TSEngine --> LocalAudit["localStorage (secureT.trustSafetyLab.v1) + Export JSON"]
    Verify["scripts/verify-bundle.mjs"]
    ReactApp --> Verify
    StaticCampus --> Verify
```

### Módulos Principais do Laboratório `/trust-safety` (`client/src/lib/trust-safety-engine.ts`)
1. **Defesa contra Desinformação Coordenada (CIB / FIMI / DISARM):** Calcula o *Temporal Synchrony Index (TSI)*, *Infrastructure Reuse Score (IRS)* e *Narrative Similarity Score (NMS)* sobre janelas de rajada, concentração de sub-redes ASN, domínios efêmeros/punycode e sobreposição estrutural DOM, aplicando teto ético de atribuição (`TECHNICAL_CLUSTER_ONLY` vs. `CORROBORATED_CAMPAIGN`).
2. **Mesa de Triagem de Incidentes & Calibração F1:** Avalia decisões de severidade (`P0`–`P3`) e contenção contra casos reais de estudo (incluindo controles benignos de sátira política multilíngue e jornalismo OSINT redigido para medir e evitar sobrecensura).
3. **Avaliador LLM Red-Teaming & Policy Enforcement:** Pipeline client-side com 5 camadas comutáveis (*Instruction Hierarchy Guard*, *Multilingual Harm Scanner*, *Base64/Payload Entropy Detector*, *Deterministic DLP Redactor* e *Defensive Context Calibration*), medindo `ASR`, `FRR` e cobertura de defesa em tempo real.

---

## 3. Stack Tecnológica Real

| Camada | Tecnologias Verificadas no Repositório |
|---|---|
| **Frontend & UI** | React `19.3.0`, TypeScript `5.9.3` (`strict`), Vite `8.3.5`, Tailwind CSS `4.3.3`, Radix UI, Wouter `3.12.0`, Lucide Icons (versiones observadas con `pnpm install --frozen-lockfile`) |
| **Motores Determinísticos** | `trust-safety-engine.ts` (TypeScript puro), `campus/academia/triage-core.mjs`, `campus/academia/threat-core.mjs` |
| **Internacionalização & A11y** | `I18nProvider` próprio (`pt`, `es`, `en`, `ca`, `fr`, `it`, `de`, `nl`, `ja`), WCAG AA, `:focus-visible`, `prefers-reduced-motion` |
| **Qualidade & Verificação** | Vitest `5.0`, Node Native Test Runner (`node --test`), `tsc --noEmit`, `scripts/verify-bundle.mjs` |
| **Backend Opcional / Tutor** | Express `4.22` (`index.ts`) + integração local opcional com Ollama |

---

## 4. Instalação e Execução em 3 Comandos

```powershell
pnpm install --frozen-lockfile
pnpm run quality:check
pnpm run dev
```

### Comandos Individuais de Verificação (CI / Produção)

```powershell
node --test tests/react-entry-integrity.test.mjs tests/deployment-integrity.test.mjs tests/reliability-20261121.test.mjs
pnpm run typecheck
pnpm test
pnpm run build
node scripts/verify-bundle.mjs
pnpm run audit
```

---

## 5. Variáveis de Ambiente (`.env.example`)

A aplicação React e todos os laboratórios do campus funcionam **100% offline-first no navegador sem variáveis de ambiente**. Para executar o servidor opcional Express/Tutor (`pnpm start`), copie `.env.example` para `.env` (nunca versione `.env`):

| Variável | Obrigatória (Frontend) | Finalidade (Servidor Opcional) |
|---|---|---|
| `NODE_ENV` | Não | Ambiente de execução (`development` / `production`) |
| `PORT` | Não | Porta HTTP do servidor Express (`3000` por padrão) |
| `SECURE_T_TUTOR_API_KEY` | Não | Chave interna para autenticar rotas opcionais do tutor no servidor |
| `OLLAMA_URL` | Não | Endpoint local do runtime LLM (`http://127.0.0.1:11434`) |
| `OLLAMA_MODEL` | Não | Modelo local utilizado pelo tutor (`llama3.2:3b`) |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Não | Persistência relacional opcional fora do modo estático |
| `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` | Não | Armazenamento de objetos opcional compativel com S3 |

---

## 6. Limitações Explícitas & Integridade Operacional

- **Sem diplomas oficiais ou telemetria oculta:** O progresso curricular e os relatórios forenses do laboratório permanecem no `localStorage` do dispositivo do estudante, exportáveis em JSON auditável.
- **Telas institucionais demonstrativas:** As rotas `/record`, `/credentials`, `/faculty`, `/admin` e `/settings` exibem avisos explícitos de modo demonstração e nunca simulam conexões ativas com provedores externos.


## Plataforma canônica / Canonical Python publication

GitHub Pages: https://belentani7.github.io/secure-t/ · Catálogo: https://belentani7.github.io/secure-t/explorar/

The existing React client remains the interactive frontend. Python 3.12 assembles its compiled output, normalizes historical navigation, indexes all published HTML, verifies 80 source weeks and 240 readers, distinguishes historical placeholders from real curriculum, removes internal Python/test artifacts from the public tree, and generates the sitemap. Git sources remain intact. The publication gate rejects broken local references and suspected credentials. This is a static deployment; GitHub Pages does not run Python HTTP services. Local read-only runtime: after a Pages-base build, run `python scripts/unify_platform.py --serve` (localhost only; catalog and health endpoints). The existing grading API and external tutor integrations are not activated by this server.

```bash
pnpm install --frozen-lockfile
VITE_BASE=/secure-t/ pnpm run build
python scripts/unify_platform.py
python scripts/unify_platform.py --serve
```
