"use client";

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { BentoView, MatchStream } from "@/lib/bento";
import { useSheetScrollLock } from "@/lib/use-sheet-scroll-lock";
import { cn } from "@/lib/utils";
import PcvpRabbit from "@/components/site/pcvp-rabbit";
import { ArrowUpRight, MapPin, Radio, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

/**
 * Transmissões ao vivo dos "Próximos jogos".
 *
 * - `StreamButton`: 1 link e nenhum outro jogo ao vivo → abre direto em nova
 *   aba; 2+ quadras ou 2+ jogos com transmissão → abre o seletor
 *   (`StreamPicker`) com o jogo clicado primeiro e os demais logo abaixo.
 * - `StreamPicker`: painel que sobe de baixo no celular e vira um card
 *   central no desktop. Usa o mesmo `Sheet` (Base UI) e a mesma trava de
 *   scroll dos painéis de atleta, que não mexe no <html>/<body> no iPhone
 *   (sem fundo vazando no Safari iOS). Uma "cobrinha" laranja gira em volta
 *   do painel e da quadra em destaque (`.border-beam-ring`, globals.css).
 * - `LiveToast`: aviso "Ao vivo agora" ao entrar no site, fechável; o
 *   fechamento vale para a sessão (sessionStorage). Com 2+ jogos ao vivo
 *   mostra "N ao vivo" e o "Assistir" abre o seletor com todos.
 */

type MatchView = BentoView["matches"][number];

const EXTERNAL = { rel: "noopener noreferrer", target: "_blank" } as const;

/** Jogos com pelo menos uma transmissão (o `streamUrl` legado já virou `streams` em lib/bento). */
export function liveMatches(matches: MatchView[]) {
  return matches.filter((m) => m.streams?.length);
}

/** O jogo escolhido primeiro, depois os demais ao vivo na ordem do calendário. */
function withFirst(first: MatchView, live: MatchView[]) {
  return [first, ...live.filter((m) => m.id !== first.id)];
}

const pillCls =
  "inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand ring-1 ring-brand/30 transition-colors hover:bg-brand hover:text-neutral-950 focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none";

/**
 * Botão "Assistir": link direto (1 transmissão e nenhum outro jogo ao vivo)
 * ou abre o seletor com este jogo primeiro e os outros ao vivo abaixo.
 */
export function StreamButton({
  match,
  live = [],
  className,
  variant = "pill",
  onPick,
}: {
  match: MatchView;
  /** Todos os jogos com transmissão (para reunir campeonatos simultâneos). */
  live?: MatchView[];
  className?: string;
  /** "solid": botão laranja cheio (usado no aviso flutuante). */
  variant?: "pill" | "solid";
  /** Chamado com a lista de jogos a exibir no seletor (o primeiro é o clicado). */
  onPick: (matches: MatchView[]) => void;
}) {
  const streams = match.streams ?? [];
  if (!streams.length) return null;
  const list = withFirst(match, live);
  const cls = cn(
    variant === "solid"
      ? "inline-flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-1.5 text-xs font-semibold text-neutral-950 transition-[filter] hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
      : pillCls,
    className,
  );
  const icon = <Radio aria-hidden className="size-3.5" />;

  if (streams.length === 1 && list.length === 1) {
    return (
      <a aria-label={`Assistir à transmissão: ${match.title} (abre em nova aba)`} className={cls} href={streams[0].url} {...EXTERNAL}>
        {icon} Assistir
      </a>
    );
  }
  const label =
    list.length > 1
      ? `Assistir: ${match.title} e mais ${list.length - 1} ${list.length > 2 ? "campeonatos" : "campeonato"} ao vivo`
      : `Assistir: escolher entre ${streams.length} quadras de ${match.title}`;
  return (
    <button aria-haspopup="dialog" aria-label={label} className={cls} onClick={() => onPick(list)} type="button">
      {icon} Assistir
      {/* no aviso com vários campeonatos, o número de quadras de um só confundiria */}
      {streams.length > 1 && !(variant === "solid" && list.length > 1) && (
        <span className={cn("rounded-full bg-current/15 px-1.5 text-[10px] leading-4 tabular-nums", variant === "solid" && "max-sm:hidden")}>{streams.length}</span>
      )}
    </button>
  );
}

/**
 * Seletor de transmissões. `matches = null` fecha.
 * 1 jogo: cabeçalho do jogo + quadras. 2+ jogos: cada campeonato vira um
 * bloco próprio (o primeiro é o clicado), todos no mesmo painel rolável.
 */
export function StreamPicker({ matches, onClose }: { matches: MatchView[] | null; onClose: () => void }) {
  const open = matches !== null && matches.length > 0;
  const sheetProps = useSheetScrollLock(open);
  // mantém o conteúdo durante a animação de saída
  const [shown, setShown] = useState<MatchView[] | null>(matches);
  if (open && matches !== shown) setShown(matches);
  const list = open ? matches : shown;
  const multi = (list?.length ?? 0) > 1;
  const first = list?.[0];
  let order = 0; // atraso em cascata contínuo entre os blocos

  return (
    <Sheet
      {...sheetProps}
      onOpenChange={(o) => !o && onClose()}
      onOpenChangeComplete={(o) => {
        sheetProps.onOpenChangeComplete(o);
        if (!o) setShown(null);
      }}
      open={open}
    >
      <SheetContent
        className={cn(
          "max-h-[85dvh] gap-0 overflow-hidden border-white/10 bg-neutral-950 p-0 text-neutral-200",
          "transition-[opacity,translate,scale] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          // celular: sobe de baixo, cantos de cima arredondados, respeita a barra do iPhone
          "rounded-t-3xl pb-[env(safe-area-inset-bottom,0px)] max-sm:data-ending-style:translate-y-full max-sm:data-starting-style:translate-y-full",
          // desktop: card centralizado que cresce levemente ao abrir
          "sm:data-[side=bottom]:inset-x-auto sm:data-[side=bottom]:top-1/2 sm:data-[side=bottom]:bottom-auto sm:data-[side=bottom]:left-1/2 sm:w-[calc(100%-3rem)] sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-2xl sm:shadow-black/40 sm:data-ending-style:scale-95 sm:data-starting-style:scale-95",
        )}
        side="bottom"
      >
        {list && first && (
          <>
            {/* borda animada em volta do painel (mesmo efeito de "Escolha sua turma") */}
            <span aria-hidden className="border-beam-ring absolute inset-0 z-10" />
            {/* puxador (só celular) */}
            <span aria-hidden className="mx-auto mt-2.5 h-1 w-10 touch-none rounded-full bg-white/15 sm:hidden" />
            <SheetHeader className="touch-none gap-1 border-b border-white/5 px-5 pt-4 pb-4 pr-14 sm:px-6 sm:pt-6">
              <span className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] text-brand uppercase">
                <LiveDot /> {multi ? "Transmissões ao vivo" : "Transmissão ao vivo"}
              </span>
              {multi ? (
                <>
                  <SheetTitle className="text-xl font-semibold text-white">{list.length} campeonatos ao vivo agora</SheetTitle>
                  <SheetDescription className="text-xs text-neutral-400">Escolha o campeonato e a quadra que quer assistir.</SheetDescription>
                </>
              ) : (
                <>
                  <SheetTitle className="text-xl font-semibold text-white">{first.title}</SheetTitle>
                  <SheetDescription className="flex items-center gap-1 text-xs text-neutral-400">
                    <MatchMeta match={first} />
                  </SheetDescription>
                </>
              )}
            </SheetHeader>
            <div className="min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5">
              {list.map((m, mi) => (
                <section
                  aria-label={multi ? m.title : undefined}
                  className={cn(multi && mi > 0 && "mt-5 border-t border-white/5 pt-5")}
                  key={m.id}
                >
                  {multi && (
                    <motion.header
                      animate={{ opacity: 1, y: 0 }}
                      className="mb-2.5 px-1"
                      initial={{ opacity: 0, y: 10 }}
                      transition={{ delay: 0.06 + order++ * 0.04, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <h3 className="min-w-0 truncate text-sm font-semibold text-white">{m.title}</h3>
                        {m.tag && <span className="shrink-0 rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand">{m.tag}</span>}
                      </span>
                      <span className="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-neutral-400">
                        <MatchMeta match={m} />
                      </span>
                    </motion.header>
                  )}
                  <ul className="grid gap-2">
                    {(m.streams ?? []).map((s, i) => (
                      <motion.li
                        animate={{ opacity: 1, y: 0 }}
                        initial={{ opacity: 0, y: 10 }}
                        key={`${s.url}-${i}`}
                        transition={{ delay: 0.06 + order++ * 0.04, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <CourtLink stream={s} />
                      </motion.li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            <p className="touch-none px-5 pb-4 text-center text-[11px] text-neutral-500 sm:px-6 sm:pb-5">As transmissões abrem no YouTube, em nova aba.</p>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function MatchMeta({ match }: { match: MatchView }) {
  return (
    <>
      <span className="shrink-0 font-semibold text-brand">{match.date}</span>
      <span aria-hidden>·</span>
      <MapPin aria-hidden className="size-3 shrink-0" /> <span className="min-w-0 truncate">{match.location}</span>
    </>
  );
}

function CourtLink({ stream }: { stream: MatchStream }) {
  const hot = Boolean(stream.featured);
  return (
    <a
      aria-label={`${stream.label}${stream.note ? ` — ${stream.note}` : ""} (abre em nova aba)`}
      className={cn(
        "group relative flex min-h-14 items-center gap-3 rounded-2xl px-4 py-3 ring-1 transition-colors focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none",
        hot
          ? "bg-gradient-to-r from-brand/15 via-brand/[0.07] to-transparent ring-brand/25 shadow-[0_8px_24px_-12px] shadow-brand/40 hover:from-brand/20"
          : "bg-white/[0.03] ring-white/5 hover:bg-white/[0.06] hover:ring-white/15",
      )}
      href={stream.url}
      {...EXTERNAL}
    >
      {/* destaque: cobrinha própria, um pouco mais rápida que a do painel */}
      {hot && <span aria-hidden className="border-beam-ring absolute inset-0 [--beam-duration:2.6s] [--beam-width:1.5px]" />}
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-xl",
          // theme-fixed: o coelho fica branco no quadrado laranja nos dois temas
          hot ? "theme-fixed bg-brand text-white shadow-md ring-1 shadow-brand/30 ring-white/20" : "bg-white/5 text-neutral-300",
        )}
      >
        {hot ? <PcvpRabbit className="w-6" /> : <Radio aria-hidden className="size-4" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-white">{stream.label}</span>
        {(stream.note || hot) && (
          <span className="mt-0.5 inline-block rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-semibold text-brand">
            {stream.note || "Destaque"}
          </span>
        )}
      </span>
      <ArrowUpRight aria-hidden className={cn("size-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5", hot ? "text-brand" : "text-neutral-500")} />
    </a>
  );
}

function LiveDot() {
  return (
    <span aria-hidden className="relative flex size-2">
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-500 opacity-75 motion-reduce:animate-none" />
      <span className="relative inline-flex size-2 rounded-full bg-red-500" />
    </span>
  );
}

const DISMISS_KEY = "pcvp:aviso-ao-vivo-fechado";

/**
 * Aviso flutuante "Ao vivo agora": aparece quando algum jogo tem transmissão
 * cadastrada. Desktop: card acima do botão de tema (canto inferior direito).
 * Celular: barra compacta embaixo, ao lado do botão de tema.
 * Com 2+ jogos ao vivo: selo "N AO VIVO", resumo dos campeonatos e o
 * "Assistir" abre o seletor com todos eles.
 */
export function LiveToast({ matches }: { matches: MatchView[] }) {
  const live = liveMatches(matches);
  const hasLive = live.length > 0;
  const [visible, setVisible] = useState(false);
  const [picking, setPicking] = useState<MatchView[] | null>(null);

  useEffect(() => {
    if (!hasLive) return;
    let dismissed = false;
    try {
      dismissed = sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch {}
    if (dismissed) return;
    // entra depois do Hero carregar, sem competir com a abertura
    const t = window.setTimeout(() => setVisible(true), 1800);
    return () => window.clearTimeout(t);
  }, [hasLive]);

  const dismiss = () => {
    setVisible(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {}
  };

  if (!hasLive) return null;
  const [main] = live;
  const multi = live.length > 1;
  const courts = (m: MatchView) => m.streams?.length ?? 0;
  const where = (m: MatchView) => (courts(m) > 1 ? `${courts(m)} quadras` : m.location);
  const SHOWN = 3; // no desktop, lista até 3 campeonatos e resume o resto

  return (
    <>
      <AnimatePresence>
        {visible && (
          <motion.aside
            animate={{ opacity: 1, y: 0, scale: 1 }}
            aria-label={multi ? `${live.length} campeonatos ao vivo` : "Transmissão ao vivo"}
            className={cn(
              "fixed z-40 flex items-center gap-3 bg-neutral-900 text-white shadow-lg ring-1 shadow-black/30 ring-white/15",
              // celular: barra da altura do botão de tema, à esquerda dele
              "bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] left-[calc(1rem+env(safe-area-inset-left,0px))] right-[calc(4.25rem+env(safe-area-inset-right,0px))] h-11 rounded-full pr-1 pl-3.5",
              // desktop: card acima do botão de tema
              "sm:right-[calc(1.5rem+env(safe-area-inset-right,0px))] sm:bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] sm:left-auto sm:h-auto sm:w-80 sm:flex-col sm:items-stretch sm:gap-3 sm:rounded-3xl sm:p-4",
            )}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* vários campeonatos (desktop): selo e × em cima, a lista ocupa a largura toda embaixo */}
            <span className={cn("flex min-w-0 flex-1 items-center gap-2.5 sm:items-start", multi && "sm:flex-wrap sm:gap-y-2")}>
              <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold tracking-[0.14em] text-red-400 sm:mt-0.5">
                <LiveDot /> {multi && <span className="tabular-nums">{live.length}</span>} AO VIVO
              </span>
              {multi ? (
                <span className="min-w-0 flex-1 sm:order-last sm:basis-full">
                  {/* celular: os nomes em uma linha só; desktop: título + lista curta */}
                  <span className="block truncate text-xs font-semibold sm:hidden">{live.map((m) => m.title).join(" · ")}</span>
                  <span className="hidden text-sm font-semibold sm:block">{live.length} campeonatos ao vivo agora</span>
                  <ul className="mt-1.5 hidden space-y-1 sm:block">
                    {live.slice(0, SHOWN).map((m) => (
                      <li className="flex min-w-0 items-center gap-1.5 text-xs text-neutral-400" key={m.id}>
                        <span aria-hidden className="size-1 shrink-0 rounded-full bg-brand" />
                        <span className="min-w-0 truncate">
                          <span className="text-neutral-200">{m.title}</span> · {where(m)}
                        </span>
                      </li>
                    ))}
                    {live.length > SHOWN && <li className="pl-2.5 text-xs text-neutral-500">+ {live.length - SHOWN} outros</li>}
                  </ul>
                </span>
              ) : (
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold sm:text-sm">{main.title}</span>
                  <span className="hidden truncate text-xs text-neutral-400 sm:block">
                    {main.date} · {where(main)}
                  </span>
                </span>
              )}
              <button
                aria-label="Fechar aviso de transmissão"
                className="hidden size-7 shrink-0 place-items-center rounded-full text-neutral-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none sm:-mt-1 sm:-mr-1 sm:ml-auto sm:grid"
                onClick={dismiss}
                type="button"
              >
                <X className="size-4" />
              </button>
            </span>
            <span className="flex shrink-0 items-center gap-0.5 sm:justify-end">
              <StreamButton className="sm:w-full sm:justify-center sm:py-2" live={live} match={main} onPick={setPicking} variant="solid" />
              <button
                aria-label="Fechar aviso de transmissão"
                className="grid size-9 shrink-0 place-items-center rounded-full text-neutral-400 transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none sm:hidden"
                onClick={dismiss}
                type="button"
              >
                <X className="size-4" />
              </button>
            </span>
          </motion.aside>
        )}
      </AnimatePresence>
      <StreamPicker matches={picking} onClose={() => setPicking(null)} />
    </>
  );
}
