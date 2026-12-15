import { useEffect, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  GraduationCap,
  Map as MapIcon,
  Search,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { Link } from "wouter";

import SiteHeader from "../components/SiteHeader";
import { CAMPUS_PROGRAMS } from "../data/campus.generated";
import { useCampusProgress } from "../hooks/useCampusProgress";
import { campusItems, courseProgress, isDone } from "../lib/progress";
import { useTranslation } from "@/lib/i18n";

const TOOLS = [
  {
    icon: Terminal,
    title: "campus.tools.soc_workstation.title",
    text: "campus.tools.soc_workstation.text",
    href: "campus/full/workstation/",
    action: "campus.tools.soc_workstation.action",
  },
  {
    icon: Activity,
    title: "campus.tools.mission_control.title",
    text: "campus.tools.mission_control.text",
    href: "campus/full/workstation/mission.html",
    action: "campus.tools.mission_control.action",
  },
  {
    icon: MapIcon,
    title: "campus.tools.observatory.title",
    text: "campus.tools.observatory.text",
    href: "campus/full/observatorio/",
    action: "campus.tools.observatory.action",
  },
  {
    icon: Activity,
    title: "campus.tools.triage_lab.title",
    text: "campus.tools.triage_lab.text",
    href: "campus/full/academia/triage.html",
    action: "campus.tools.triage_lab.action",
  },
  {
    icon: ShieldCheck,
    title: "campus.tools.threat_model.title",
    text: "campus.tools.threat_model.text",
    href: "campus/full/academia/threat-studio.html",
    action: "campus.tools.threat_model.action",
  },
  {
    icon: ShieldCheck,
    title: "campus.tools.open_threats.title",
    text: "campus.tools.open_threats.text",
    href: "campus/full/amenazas.html",
    action: "campus.tools.open_threats.action",
  },
  {
    icon: Search,
    title: "campus.tools.search.title",
    text: "campus.tools.search.text",
    href: "campus/full/buscar.html",
    action: "campus.tools.search.action",
  },
  {
    icon: GraduationCap,
    title: "campus.tools.academy.title",
    text: "campus.tools.academy.text",
    href: "campus/full/academia/",
    action: "campus.tools.academy.action",
  },
] as const;


const DECISION_CASES = [
  { title: "Correo de identidad dudosa", context: "Un mensaje simulado pide validar la cuenta de una empleada mediante un enlace que no pertenece al dominio de la organización.", options: ["Abrir el enlace para confirmar", "Reportar el mensaje y verificar por un canal independiente", "Reenviar el enlace a toda la plantilla"], correct: 1, explanation: "Verifica por un canal conocido y reporta al equipo responsable. No visites enlaces sospechosos ni los distribuyas." },
  { title: "Acceso inusual", context: "Un registro sintético muestra un acceso desde un dispositivo desconocido después de varios intentos fallidos.", options: ["Preservar los registros, verificar con el usuario y escalar según el procedimiento", "Borrar los registros", "Ignorar el evento porque el acceso tuvo éxito"], correct: 0, explanation: "Conserva la evidencia, valida el contexto y activa el procedimiento de respuesta. Un acceso exitoso no demuestra legitimidad." },
  { title: "Archivo compartido", context: "Un documento interno ficticio aparece accesible a cualquier persona con el enlace, aunque solo debería verlo un equipo.", options: ["Difundir el enlace para averiguar quién lo abrió", "Eliminar todos los documentos del equipo", "Restringir el acceso al grupo autorizado y revisar el alcance de la exposición"], correct: 2, explanation: "Aplica el mínimo privilegio, preserva los datos de acceso disponibles y comunica la posible exposición al responsable." },
  { title: "Actualización de seguridad", context: "Una aplicación interna de demostración tiene una corrección de seguridad disponible. Existe un entorno de pruebas y un procedimiento de rollback.", options: ["Probar la actualización, verificar el resultado y desplegar siguiendo el procedimiento", "Desactivar permanentemente las actualizaciones", "Actualizar sin copia ni posibilidad de recuperación"], correct: 0, explanation: "Valida el parche en un entorno controlado y despliega con medidas de recuperación. Prioriza según el riesgo." },
  { title: "Copia de seguridad", context: "La copia de seguridad de un conjunto de datos sintéticos existe, pero nadie ha comprobado que pueda restaurarse.", options: ["Dar por garantizada la recuperación", "Restaurar una copia en un entorno aislado y verificar su integridad", "Eliminar la copia antigua antes de verificar"], correct: 1, explanation: "Una copia solo demuestra su utilidad cuando puedes restaurarla y verificar la integridad de los datos." },
  { title: "Datos de laboratorio", context: "Un alumno quiere usar datos reales de clientes para practicar un ejercicio de análisis de registros.", options: ["Publicar los registros sin cambios", "Compartirlos mediante una cuenta personal", "Usar datos sintéticos o un conjunto autorizado y minimizado"], correct: 2, explanation: "Minimiza datos y trabaja con conjuntos sintéticos o explícitamente autorizados. La formación no justifica exponer datos personales." },
] as const;


const DECISION_TRANSLATIONS = {"pt":[["E-mail de identidade duvidosa","Uma mensagem simulada pede a uma funcionária que valide a conta por um link fora do domínio da organização.",["Abrir o link para confirmar","Reportar a mensagem e verificar por um canal independente","Reencaminhar o link para toda a equipe"],"Verifique por um canal conhecido e informe a equipe responsável. Não visite nem distribua links suspeitos."],["Acesso incomum","Um registro sintético mostra acesso de um dispositivo desconhecido após várias tentativas malsucedidas.",["Preservar os registros, verificar com o usuário e escalar conforme o procedimento","Apagar os registros","Ignorar o evento porque o acesso foi bem-sucedido"],"Preserve as evidências, valide o contexto e acione o procedimento de resposta. Um acesso bem-sucedido não comprova legitimidade."],["Arquivo compartilhado","Um documento interno fictício está acessível a qualquer pessoa com o link, embora devesse estar restrito a uma equipe.",["Divulgar o link para descobrir quem o abriu","Apagar todos os documentos da equipe","Restringir o acesso ao grupo autorizado e revisar o alcance da exposição"],"Aplique o menor privilégio, preserve os registros disponíveis e comunique a possível exposição ao responsável."],["Atualização de segurança","Uma aplicação interna de demonstração tem uma correção disponível, um ambiente de testes e um procedimento de reversão.",["Testar a atualização, verificar o resultado e implantar conforme o procedimento","Desativar permanentemente as atualizações","Atualizar sem backup ou possibilidade de recuperação"],"Valide a correção em ambiente controlado e implante com medidas de recuperação. Priorize conforme o risco."],["Backup","Existe uma cópia de dados sintéticos, mas ninguém verificou se ela pode ser restaurada.",["Considerar a recuperação garantida","Restaurar uma cópia em ambiente isolado e verificar a integridade","Apagar a cópia anterior antes de verificar"],"Um backup demonstra sua utilidade quando pode ser restaurado e sua integridade verificada."],["Dados de laboratório","Um estudante quer usar dados reais de clientes em um exercício de análise de registros.",["Publicar os registros sem alterações","Compartilhá-los por uma conta pessoal","Usar dados sintéticos ou um conjunto autorizado e minimizado"],"Minimize dados e use conjuntos sintéticos ou expressamente autorizados. A formação não justifica expor dados pessoais."]],"en":[["Suspicious identity email","A simulated message asks an employee to validate their account through a link outside the organization's domain.",["Open the link to confirm","Report the message and verify through an independent channel","Forward the link to the entire staff"],"Verify through a known channel and report to the responsible team. Do not visit or distribute suspicious links."],["Unusual access","A synthetic log shows access from an unknown device after several failed attempts.",["Preserve logs, verify with the user and escalate according to procedure","Delete the logs","Ignore the event because access succeeded"],"Preserve evidence, validate context and activate the response procedure. Successful access does not prove legitimacy."],["Shared file","A fictional internal document is accessible to anyone with the link, although only one team should see it.",["Distribute the link to find out who opened it","Delete every team document","Restrict access to the authorized group and review the scope of exposure"],"Apply least privilege, preserve available access logs and report potential exposure to the responsible party."],["Security update","A demonstration application has a security fix, a test environment and a rollback procedure.",["Test the update, verify the result and deploy according to procedure","Permanently disable updates","Update without a backup or recovery option"],"Validate the patch in a controlled environment and deploy with recovery measures. Prioritize based on risk."],["Backup","A backup of synthetic data exists, but nobody has checked whether it can be restored.",["Assume recovery is guaranteed","Restore a copy in an isolated environment and verify integrity","Delete the older backup before verification"],"A backup proves useful when restoration and data integrity can be verified."],["Lab data","A student wants to use real customer data for a log analysis exercise.",["Publish the logs unchanged","Share them through a personal account","Use synthetic data or an authorized, minimized dataset"],"Minimize data and use synthetic or explicitly authorized datasets. Training does not justify exposing personal data."]]} as const;
const DECISION_LABELS = {"es":["Laboratorio de decisiones","Decisiones de defensa digital","Seis situaciones ficticias de seguridad. Practica decisiones de contención, privacidad y recuperación sin acceder a sistemas reales.","Casos respondidos","Aciertos","Resultado","Evaluación de práctica, no certificación. Tu resultado se guarda en este navegador cuando el almacenamiento local está disponible.","Repetir laboratorio","CASO","¿Qué acción es más adecuada?","respuesta recomendada","revisar","Correcto.","Revisa esta decisión.","Ver resultado","Siguiente caso"],"pt":["Laboratório de decisões","Decisões de defesa digital","Seis situações fictícias de segurança. Pratique contenção, privacidade e recuperação sem acessar sistemas reais.","Casos respondidos","Acertos","Resultado","Avaliação de prática, não certificação. Seu resultado é salvo neste navegador quando o armazenamento local está disponível.","Repetir laboratório","CASO","Qual ação é mais adequada?","resposta recomendada","revisar","Correto.","Revise esta decisão.","Ver resultado","Próximo caso"],"en":["Decision laboratory","Digital defense decisions","Six fictional security situations. Practice containment, privacy and recovery without accessing real systems.","Cases answered","Correct answers","Result","Practice assessment, not certification. Your result is saved in this browser when local storage is available.","Repeat laboratory","CASE","Which action is most appropriate?","recommended answer","review","Correct.","Review this decision.","View result","Next case"]} as const;
const DECISION_STORAGE_KEY = "secure-t.decision-lab.v1";
type DecisionAttempt = { step: number; choice: number | null; score: number };
function readDecisionAttempt(): DecisionAttempt {
  const empty = { step: 0, choice: null, score: 0 };
  try {
    const raw = JSON.parse(window.localStorage.getItem(DECISION_STORAGE_KEY) || "null");
    if (!raw || !Number.isInteger(raw.step) || raw.step < 0 || raw.step > DECISION_CASES.length ||
        !Number.isInteger(raw.score) || raw.score < 0 ||
        raw.score > raw.step + Number(raw.choice !== null) ||
        (raw.choice !== null && (!Number.isInteger(raw.choice) || raw.choice < 0 || raw.choice > 2 || raw.step === DECISION_CASES.length))) return empty;
    return { step: raw.step, choice: raw.choice, score: raw.score };
  } catch { return empty; }
}
function DecisionLab() {
  const { lang } = useTranslation();
  const [selectedLanguage, setSelectedLanguage] = useState<"es" | "pt" | "en" | null>(null);
  const language = selectedLanguage ?? (lang === "pt" || lang === "en" ? lang : "es");
  const copy = DECISION_LABELS[language];
  const [attempt, setAttempt] = useState<DecisionAttempt>(readDecisionAttempt);
  const { step, choice, score } = attempt;
  useEffect(() => {
    try { window.localStorage.setItem(DECISION_STORAGE_KEY, JSON.stringify(attempt)); }
    catch { /* Continue in memory if browser storage is unavailable. */ }
  }, [attempt]);
  const finished = step >= DECISION_CASES.length;
  const idx = Math.min(step, DECISION_CASES.length - 1);
  const original = DECISION_CASES[idx];
  const translated = language === "es" ? null : DECISION_TRANSLATIONS[language][idx];
  const scenario = translated ? { title: translated[0], context: translated[1], options: translated[2], explanation: translated[3], correct: original.correct } : original;
  function answer(value: number) {
    if (choice !== null || finished) return;
    setAttempt(previous => previous.choice !== null || previous.step >= DECISION_CASES.length ? previous : { ...previous, choice: value, score: previous.score + Number(value === scenario.correct) });
  }
  function restart() { setAttempt({ step: 0, choice: null, score: 0 }); }
  return (
    <section id="decision-lab" lang={language} aria-labelledby="decision-lab-title" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-16 lg:px-8">
      <div className="overflow-hidden rounded-[28px] border border-[#b8f36b]/25 bg-gradient-to-br from-[#172d30] to-[#071016] p-5 shadow-xl sm:p-10">
        <p className="font-mono text-xs uppercase tracking-widest text-[#b8f36b]">Secure T / {copy[0]}</p>
        <h2 id="decision-lab-title" className="mt-3 font-display text-3xl font-bold sm:text-5xl">{copy[1]}</h2>
        <p className="mt-4 max-w-2xl text-white/75">{copy[2]}</p>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Português / Español / English">{(["pt", "es", "en"] as const).map(value => <button key={value} type="button" lang={value} aria-pressed={language === value} onClick={() => setSelectedLanguage(value)} className={"rounded-lg border px-3 py-2 text-sm " + (language === value ? "border-[#b8f36b] text-[#b8f36b]" : "border-white/20")}>{({pt:"Português",es:"Español",en:"English"})[value]}</button>)}</div>
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 text-sm text-white/80">
          <span>{copy[3]}: {finished ? DECISION_CASES.length : step + Number(choice !== null)} / {DECISION_CASES.length}</span>
          <span>{copy[4]}: {score}</span>
        </div>
        <progress aria-label={copy[3]} max={DECISION_CASES.length} value={finished ? DECISION_CASES.length : step + Number(choice !== null)} className="mt-2 h-2 w-full accent-[#b8f36b]" />
        {finished ? <div className="mt-8 rounded-2xl border border-white/15 bg-black/20 p-6">
          <h3 className="text-2xl font-bold">{copy[5]}: {score} / {DECISION_CASES.length}</h3>
          <p className="mt-3 text-white/75">{copy[6]}</p>
          <button type="button" onClick={restart} className="mt-5 min-h-12 rounded-xl bg-[#b8f36b] px-5 py-3 font-bold text-[#071016]">{copy[7]}</button>
        </div> : <div className="mt-8 grid gap-6 lg:grid-cols-[.85fr_1.15fr]">
          <article className="rounded-2xl border border-white/15 bg-black/20 p-5">
            <p className="font-mono text-xs text-[#b8f36b]">{copy[8]} {String(step + 1).padStart(2, "0")}</p>
            <h3 className="mt-3 text-2xl font-semibold">{scenario.title}</h3>
            <p className="mt-3 leading-relaxed text-white/80">{scenario.context}</p>
          </article>
          <div className="grid gap-3">
            <p className="font-semibold">{copy[9]}</p>
            {scenario.options.map((option, i) => <button key={option} type="button" disabled={choice !== null} onClick={() => answer(i)} className={"min-h-12 rounded-xl border p-4 text-left " + (choice !== null && i === scenario.correct ? "border-[#b8f36b] bg-[#b8f36b]/10" : choice === i ? "border-red-400 bg-red-500/10" : "border-white/20 bg-white/5 hover:border-white/50")}>{option}{choice !== null && i === scenario.correct ? ` — ${copy[10]}` : choice === i ? ` — ${copy[11]}` : ""}</button>)}
            {choice !== null && <div role="status" className="rounded-xl border border-white/15 bg-black/20 p-4"><strong>{choice === scenario.correct ? copy[12] : copy[13]}</strong><p className="mt-2 text-white/80">{scenario.explanation}</p></div>}
            {choice !== null && <button type="button" onClick={() => setAttempt(previous => previous.choice === null ? previous : { ...previous, step: previous.step + 1, choice: null })} className="min-h-12 rounded-xl bg-[#b8f36b] px-5 py-3 font-bold text-[#071016]">{step === DECISION_CASES.length - 1 ? copy[14] : copy[15]}</button>}
          </div>
        </div>}
      </div>
    </section>
  );
}

const SEARCH_COPY = {
  es: ["Buscar programas, objetivos y semanas", "Ej. phishing, seguridad, redes…", "programas", "No hay programas que coincidan. Prueba otra búsqueda."],
  pt: ["Buscar programas, objetivos e semanas", "Ex. phishing, segurança, redes…", "programas", "Nenhum programa encontrado. Tente outra busca."],
  en: ["Search programs, objectives and weeks", "E.g. phishing, security, networks…", "programs", "No matching programs. Try another search."],
} as const;
function normalizeSearch(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}
export default function Campus() {
  const { t, lang } = useTranslation();
  const searchCopy = SEARCH_COPY[lang === "pt" || lang === "en" ? lang : "es"];
  const { state } = useCampusProgress();
  const [query, setQuery] = useState("");
  const searchTerms = normalizeSearch(query).trim().split(/\s+/).filter(Boolean);
  const matchingPrograms = CAMPUS_PROGRAMS.filter(program => {
    const text = normalizeSearch([program.title, program.description, ...program.objectives,
      ...program.weeks.map(week => `${week.title} ${week.objective}`)].join(" "));
    return searchTerms.every(term => text.includes(term));
  });

  const totalWeeks = CAMPUS_PROGRAMS.reduce(
    (total, program) => total + program.weeks.length,
    0,
  );
  const totalHours = CAMPUS_PROGRAMS.reduce(
    (total, program) => total + program.hours,
    0,
  );
  const totalItems = CAMPUS_PROGRAMS.reduce(
    (total, program) => total + campusItems(program.weeks.length).length,
    0,
  );
  const completedItems = CAMPUS_PROGRAMS.reduce((total, program) => {
    const items = campusItems(program.weeks.length);
    return total + courseProgress(state, program.slug, items).done;
  }, 0);
  const globalPercent = totalItems
    ? Math.round((completedItems / totalItems) * 100)
    : 0;

  const resources = [
    ...new Map(
      CAMPUS_PROGRAMS.flatMap(program =>
        program.resources.map(resource => [resource.url, resource]),
      ),
    ).values(),
  ].slice(0, 12);

  return (
    <div className="min-h-screen bg-[#071016] text-[#f3f7f3]">
      <a
        href="#campus-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-[#b8f36b] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#071016]"
      >
        {t("skip.content")}
      </a>
      <SiteHeader />

      <main id="campus-main">
        <section className="mx-auto grid max-w-7xl gap-12 px-5 pb-16 pt-16 lg:grid-cols-[1.15fr_.85fr] lg:items-end lg:px-8 lg:pb-24 lg:pt-24">
          <div>
            <h1 className="max-w-4xl font-display text-5xl font-bold leading-[.94] tracking-[-.04em] sm:text-7xl">
              {t("campus.hero.title")}
              <br />
              <span className="text-[#b8f36b]">{t("campus.hero.sub")}</span>
            </h1>
            <p className="mt-8 max-w-2xl text-lg leading-relaxed text-white/70">
              {t("campus.intro")}
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a
                href="#programs"
                className="inline-flex items-center gap-2 rounded-xl bg-[#b8f36b] px-5 py-3.5 text-sm font-bold text-[#071016] transition hover:bg-[#d0ff9a]"
              >
                {t("campus.browse_programs")} <ArrowUpRight className="size-4" />
              </a>
              <Link
                href="/progress"
                className="rounded-xl border border-white/15 px-5 py-3.5 text-sm font-semibold text-white/80 transition hover:border-white/30 hover:bg-white/5"
              >
                {t("campus.continue_left_off")}
              </Link>
            </div>
            <div lang="es" className="mt-4 flex flex-wrap gap-x-6 text-sm text-white/90">
              <a className="inline-flex min-h-11 items-center gap-2 underline underline-offset-4" href={import.meta.env.BASE_URL + "estudiar/index.html"}>
                Biblioteca de 80 semanas <ArrowUpRight aria-hidden="true" className="size-4" />
              </a>
              <a className="inline-flex min-h-11 items-center gap-2 underline underline-offset-4" href={import.meta.env.BASE_URL + "campus/full/workstation/turno.html"}>
                Turno de guardia <ArrowUpRight aria-hidden="true" className="size-4" />
              </a>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-x-8 gap-y-6 border-t border-white/10 pt-6 text-sm">
            <div>
              <dt className="text-white/60">{t("campus.stats.programs")}</dt>
              <dd className="mt-1 font-display text-3xl font-bold text-white">
                {CAMPUS_PROGRAMS.length}
              </dd>
            </div>
            <div>
              <dt className="text-white/60">{t("campus.stats.weeks")}</dt>
              <dd className="mt-1 font-display text-3xl font-bold text-white">
                {totalWeeks}
              </dd>
            </div>
            <div>
              <dt className="text-white/60">{t("campus.stats.hours")}</dt>
              <dd className="mt-1 font-display text-3xl font-bold text-white">
                {totalHours}
              </dd>
            </div>
            <div>
              <dt className="text-white/60">{t("campus.stats.local_progress")}</dt>
              <dd className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-3xl font-bold text-[#b8f36b]">
                  {globalPercent}%
                </span>
                <span className="text-white/50">
                  {completedItems}/{totalItems}
                </span>
              </dd>
            </div>
          </dl>
        </section>

        <nav
          aria-label={t("campus.nav.label")}
          className="border-y border-white/10"
        >
          <ul className="mx-auto flex max-w-7xl gap-6 overflow-x-auto px-5 py-3 text-sm text-white/70 lg:px-8">
            <li>
              <a href="#programs" className="hover:text-white">
                {t("campus.nav.programs")}
              </a>
            </li>
            <li>
              <a href="#tools" className="hover:text-white">
                {t("campus.nav.tools")}
              </a>
            </li>
            <li>
              <a href="#sources" className="hover:text-white">
                {t("campus.nav.sources")}
              </a>
            </li>
            <li>
              <a href="#evidence" className="hover:text-white">
                {t("campus.nav.evidence")}
              </a>
            </li>
          </ul>
        </nav>

        <DecisionLab />
        <section id="programs" className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24">
          <div className="max-w-3xl">
            <h2 className="font-display text-4xl font-bold tracking-[-.04em] sm:text-5xl">
              {t("campus.programs.heading")}
            </h2>
            <p className="mt-4 text-white/70">{t("campus.programs.sub")}</p>
          </div>

          <div className="mt-8 max-w-xl">
            <label htmlFor="program-search" className="mb-2 block text-sm font-semibold text-white/80">{searchCopy[0]}</label>
            <input id="program-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={searchCopy[1]} className="w-full rounded-xl border border-white/25 bg-white/5 px-4 py-3 text-white placeholder:text-white/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#b8f36b]" />
            <p className="mt-2 text-sm text-white/60" role="status" aria-live="polite">{matchingPrograms.length} / {CAMPUS_PROGRAMS.length} {searchCopy[2]}</p>
          </div>
          {matchingPrograms.length === 0 && <p className="mt-8 text-white/70">{searchCopy[3]}</p>}
          <ol className="mt-12 divide-y divide-white/10 border-y border-white/10">
            {matchingPrograms.map((program, index) => {
              const items = campusItems(program.weeks.length);
              const progress = courseProgress(state, program.slug, items);
              return (
                <li key={program.slug} id={program.slug} className="scroll-mt-24 py-10">
                  <article className="grid gap-8 lg:grid-cols-[3rem_1fr_18rem]">
                    <p className="font-mono text-sm text-[#b8f36b]">
                      {String(index + 1).padStart(2, "0")}
                    </p>

                    <div>
                      <h3 className="max-w-2xl font-display text-2xl font-bold leading-tight sm:text-3xl">
                        {program.title}
                      </h3>
                      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/70">
                        {program.description}
                      </p>

                      <div className="mt-6 grid gap-6 sm:grid-cols-2">
                        <div>
                          <h4 className="text-sm font-semibold text-white/75">
                            {t("campus.objectives")}
                          </h4>
                          <ul className="mt-3 space-y-2 text-sm text-white/70">
                            {program.objectives.map(objective => (
                              <li key={objective} className="flex gap-2">
                                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#49dce8]" />
                                {objective}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-white/75">
                            {t("campus.assessment")}
                          </h4>
                          <ul className="mt-3 space-y-2 text-sm text-white/70">
                            {program.assessment.map(item => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <details className="group mt-8 border-t border-white/10 pt-4">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-white/80">
                          <span>
                            {t("campus.see_weeks", { count: program.weeks.length })}
                          </span>
                          <span className="text-[#b8f36b] group-open:hidden">
                            {t("campus.open")}
                          </span>
                          <span className="hidden text-[#b8f36b] group-open:inline">
                            {t("campus.close")}
                          </span>
                        </summary>
                        <ol className="mt-4 divide-y divide-white/5">
                          {program.weeks.map(week => {
                            const id = `semana-${String(week.number).padStart(2, "0")}`;
                            const done = isDone(state, program.slug, id);
                            return (
                              <li
                                key={week.number}
                                className="grid gap-2 py-3 sm:grid-cols-[3rem_1fr_auto] sm:items-baseline"
                              >
                                <span className="font-mono text-xs text-white/60">
                                  W{String(week.number).padStart(2, "0")}
                                </span>
                                <div>
                                  <a
                                    href={`${program.links.course}#semana-${week.number}`}
                                    className="text-sm font-semibold text-white/80 underline-offset-4 hover:text-[#b8f36b] hover:underline"
                                  >
                                    {week.title}
                                  </a>
                                  <p className="mt-1 max-w-3xl text-xs leading-relaxed text-white/60">
                                    {week.objective}
                                  </p>
                                </div>
                                <span
                                  className={`text-xs ${
                                    done ? "text-[#b8f36b]" : "text-white/25"
                                  }`}
                                >
                                  {done ? t("campus.done") : t("campus.not_started")}
                                </span>
                              </li>
                            );
                          })}
                        </ol>
                      </details>
                    </div>

                    <aside className="self-start border-t border-white/10 pt-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                      <p className="text-sm text-white/60">
                        {program.hours} {t("campus.hours_label", { hours: program.hours, lang: program.language })}
                      </p>
                      <div className="mt-3">
                        <div
                          className="h-1.5 overflow-hidden rounded-full bg-white/10"
                          role="progressbar"
                          aria-valuenow={progress.percent}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${program.title} progress`}
                        >
                          <div
                            className="h-full rounded-full bg-[#b8f36b]"
                            style={{ width: `${progress.percent}%` }}
                          />
                        </div>
                        <p className="mt-2 text-xs text-white/60">
                          {progress.done}/{progress.total} items ·{" "}
                          {progress.percent}%
                        </p>
                      </div>
                      <div className="mt-5 flex flex-col gap-2 text-sm">
                        <a
                          href={program.links.course}
                          className="inline-flex items-center gap-2 font-semibold text-[#b8f36b] hover:underline"
                        >
                          {t("campus.open_course")} <ArrowUpRight className="size-4" />
                        </a>
                        <a
                          href={`${program.links.course}#quiz`}
                          className="text-white/60 hover:text-white"
                        >
                          {t("campus.quiz")}
                        </a>
                        <a
                          href={`${program.links.course}#rubrica`}
                          className="text-white/60 hover:text-white"
                        >
                          {t("campus.rubric")}
                        </a>
                        <a
                          href={`${program.links.course}#glosario`}
                          className="text-white/60 hover:text-white"
                        >
                          {t("campus.glossary")}
                        </a>
                        <a
                          href={`${program.links.course}#examen`}
                          className="text-white/60 hover:text-white"
                        >
                          {t("campus.final_exam")}
                        </a>
                        <Link
                          href="/progress"
                          className="mt-2 text-white/60 hover:text-white"
                        >
                          {t("campus.mark_progress")}
                        </Link>
                      </div>
                      <div className="mt-6 border-t border-white/10 pt-4">
                        <p className="flex items-center gap-2 text-xs font-semibold text-white/60">
                          <FlaskConical className="size-4 text-[#49dce8]" />{" "}
                          {program.lab.title}
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-white/60">
                          {program.lab.intro}
                        </p>
                        <a
                          href={`${program.links.course}#laboratorio`}
                          className="mt-3 inline-flex text-xs font-semibold text-[#49dce8] hover:underline"
                        >
                          {t("campus.open_lab")}
                        </a>
                      </div>
                    </aside>
                  </article>
                </li>
              );
            })}
          </ol>
        </section>

        <section
          id="tools"
          className="border-y border-white/10 bg-[#0b171d]/70 py-16 lg:py-24"
        >
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="max-w-3xl">
              <h2 className="font-display text-4xl font-bold tracking-[-.04em] sm:text-5xl">
                {t("campus.tools_heading")}
              </h2>
              <p className="mt-4 text-white/70">{t("campus.tools_sub")}</p>
            </div>
            <div className="mt-8 rounded-2xl border border-[#b8f36b]/35 bg-[#101d24] p-6 sm:flex sm:items-center sm:justify-between sm:gap-6">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#b8f36b]">
                  {t("home.ts_lab.badge")}
                </p>
                <h3 className="mt-2 font-display text-xl font-bold text-white">
                  {t("home.ts_lab.title")}
                </h3>
                <p className="mt-2 max-w-2xl text-sm text-white/70">
                  {t("home.ts_lab.desc")}
                </p>
              </div>
              <Link
                href="/trust-safety"
                className="mt-4 inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#b8f36b] px-4 py-3 text-sm font-bold text-[#071016] transition hover:bg-[#d0ff9a] sm:mt-0"
              >
                {t("home.ts_lab.cta")} <ArrowUpRight className="size-4" />
              </Link>
            </div>
            <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">
              {TOOLS.map(tool => {
                const Icon = tool.icon;
                return (
                  <li key={tool.href}>
                    <a
                      href={tool.href}
                      className="group flex flex-wrap items-center gap-4 py-5 transition hover:bg-white/[.02]"
                    >
                      <span className="grid size-10 place-items-center rounded-xl bg-white/5 text-[#b8f36b]">
                        <Icon className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-white/85">
                          {t(tool.title)}
                        </span>
                        <span className="mt-1 block text-sm text-white/60">
                          {t(tool.text)}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-white/70 group-hover:text-[#b8f36b]">
                        {t(tool.action)} <ArrowUpRight className="size-4" />
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section id="sources" className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-[.7fr_1.3fr]">
            <div>
              <h2 className="font-display text-4xl font-bold tracking-[-.04em]">
                {t("campus.sources_heading")}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-white/60">
                {t("campus.sources_sub")}
              </p>
              <a
                href="campus/full/buscar.html"
                className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#b8f36b] hover:underline"
              >
                {t("campus.search_library")} <ArrowUpRight className="size-4" />
              </a>
            </div>
            <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {resources.map(resource => (
                <li key={resource.url}>
                  <a
                    href={resource.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="group flex items-baseline gap-2 text-sm text-white/65 hover:text-white"
                  >
                    <BookOpen className="size-4 shrink-0 text-[#49dce8]" />
                    <span className="group-hover:underline">
                      {resource.label}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          id="evidence"
          className="border-t border-white/10 bg-[#0b171d]/70 py-16 lg:py-20"
        >
          <div className="mx-auto grid max-w-7xl gap-8 px-5 lg:grid-cols-[1fr_1fr] lg:px-8">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-[-.04em] sm:text-4xl">
                {t("campus.evidence_heading")}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-white/60">
                {t("campus.evidence_sub")}
              </p>
            </div>
            <div className="grid gap-4 text-sm text-white/60 sm:grid-cols-3">
              <div className="border-t border-[#b8f36b]/40 pt-3">
                <p className="font-mono text-2xl text-[#b8f36b]">30%</p>
                <p className="mt-1">{t("campus.weekly_exercises")}</p>
              </div>
              <div className="border-t border-[#49dce8]/40 pt-3">
                <p className="font-mono text-2xl text-[#49dce8]">30%</p>
                <p className="mt-1">{t("campus.formative_quizzes")}</p>
              </div>
              <div className="border-t border-[#ff8377]/40 pt-3">
                <p className="font-mono text-2xl text-[#ff8377]">40%</p>
                <p className="mt-1">{t("campus.final_evidence")}</p>
              </div>
            </div>
          </div>
          <p className="mx-auto mt-10 max-w-7xl px-5 text-xs leading-relaxed text-white/50 lg:px-8">
            {t("campus.disclaimer")}
          </p>
        </section>
      </main>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <p className="flex items-center gap-2 text-white/70">
            <GraduationCap className="size-4 text-[#b8f36b]" /> {t("campus.footer_label")}
          </p>
          <div className="flex flex-wrap gap-5">
            <Link href="/" className="hover:text-white">
              {t("footer.home")}
            </Link>
            <Link href="/progress" className="hover:text-white">
              {t("footer.progress")}
            </Link>
            <Link href="/mentor" className="hover:text-white">
              {t("footer.mentor")}
            </Link>
            <a href="campus/full/progreso.html" className="hover:text-white">
              {t("footer.campus_progress")}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
