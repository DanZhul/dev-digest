/* PrBriefCard — the PR brief: summary, risk areas and a review reading order,
   with Generate / Refresh. Reads the stored brief; generating is an explicit
   click. Model text is rendered as plain text only. */
"use client";

import React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button, Card, Icon, SectionLabel, SEV, Skeleton } from "@devdigest/ui";
import type { PrBrief, ReviewRecord } from "@devdigest/shared";
import { useGenerateBrief, usePrBrief } from "@/lib/hooks/brief";
import { usePrReviews } from "@/lib/hooks/reviews";
import { VerdictBanner } from "../../../VerdictBanner";
import { RISK_KIND_ICON, RISK_SEVERITY_SEV, SETTINGS_MODELS_HREF, SKELETON_WIDTHS } from "./constants";
import { blockerCount, briefErrorKind, contentKeys, missingNotes, newestVerdictReview, openLabel, parseRiskRef } from "./helpers";
import { contentFor, riskIconFor, s } from "./styles";

interface PrBriefCardProps {
  prId: string;
  onOpenFile: (file: string, line: number | null) => void;
}

export function PrBriefCard({ prId, onOpenFile }: PrBriefCardProps) {
  const t = useTranslations("brief");
  const { data } = usePrBrief(prId);
  const verdictReview = newestVerdictReview(usePrReviews(prId).data);
  const generate = useGenerateBrief(prId);
  const brief = data?.brief ?? null;
  const pending = generate.isPending;

  // Focus goes back to Generate / Refresh once a generation ends.
  const actionRef = React.useRef<HTMLSpanElement>(null);
  const wasPending = React.useRef(false);
  React.useEffect(() => {
    if (wasPending.current && !pending) actionRef.current?.querySelector("button")?.focus();
    wasPending.current = pending;
  }, [pending]);

  const run = () => generate.mutate();
  const action = (
    <span ref={actionRef} style={s.actions}>
      {brief && data?.stale && <span style={s.muted}>{t("card.stale")}</span>}
      {pending && <span style={s.muted}>{t("card.generating")}</span>}
      <Button size="sm" icon="RefreshCw" disabled={pending} onClick={run}>
        {brief ? t("card.refresh") : t("card.generate")}
      </Button>
    </span>
  );

  return (
    <section>
      <Card pad>
        <SectionLabel icon="FileText" right={action}>
          {t("card.title")}
        </SectionLabel>
        <div style={contentFor(pending && !!brief)}>
          {brief ? (
            <BriefBody key={brief.generated_at} brief={brief} verdictReview={verdictReview} onOpenFile={onOpenFile} />
          ) : pending ? (
            <div style={s.body}>
              {SKELETON_WIDTHS.map((w) => (
                <Skeleton key={w} width={w} />
              ))}
            </div>
          ) : (
            <span style={s.muted}>{t("card.empty")}</span>
          )}
        </div>
        {generate.isError && (
          <div role="alert" style={s.alert}>
            {briefErrorKind(generate.error) === "not_configured" ? (
              <>
                <span>{t("card.notConfigured")}</span>
                <Link href={SETTINGS_MODELS_HREF} style={s.link}>
                  {t("card.notConfiguredLink")}
                </Link>
              </>
            ) : (
              <>
                <span>{t("card.error", { reason: generate.error.message })}</span>
                <Button size="sm" onClick={run}>
                  {t("card.retry")}
                </Button>
              </>
            )}
          </div>
        )}
      </Card>
    </section>
  );
}

function BriefBody({
  brief,
  verdictReview,
  onOpenFile,
}: {
  brief: PrBrief;
  verdictReview: ReviewRecord | null;
  onOpenFile: PrBriefCardProps["onOpenFile"];
}) {
  const t = useTranslations("brief");
  const notes = missingNotes(brief.missing, brief.trimmed);
  const labelOf = ({ key, values }: ReturnType<typeof openLabel>) => t(key, values);
  const [expanded, setExpanded] = React.useState<ReadonlySet<string>>(new Set());
  const toggle = (k: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (!next.delete(k)) next.add(k);
      return next;
    });
  const riskKeys = contentKeys(brief.risks.map((r) => `${r.kind}:${r.title}`));
  const focusKeys = contentKeys(brief.review_focus.map((f) => `${f.file}:${f.line}:${f.reason}`));
  const noteKeys = contentKeys(notes.map((n) => `${n.key}:${JSON.stringify(n.values)}`));
  return (
    <div style={s.body}>
      {verdictReview?.verdict && (
        <VerdictBanner
          verdict={verdictReview.verdict}
          summary={null}
          score={verdictReview.score}
          findingsCount={verdictReview.findings.length}
          blockers={blockerCount(verdictReview.findings)}
        />
      )}
      <p style={s.summary}>{brief.summary}</p>

      <div style={s.body}>
        <h3 style={s.heading}>{t("card.risks")}</h3>
        {brief.risks.length === 0 ? (
          <span style={s.muted}>{t("noRisks")}</span>
        ) : (
          <ul style={s.list}>
            {brief.risks.map((risk, i) => {
              const key = riskKeys[i]!;
              const ref = risk.file_refs[0];
              const target = ref ? parseRiskRef(ref) : null;
              const sev = SEV[RISK_SEVERITY_SEV[risk.severity]];
              const KindIcon = Icon[RISK_KIND_ICON[risk.kind] ?? "Info"];
              const open = expanded.has(key);
              return (
                <li key={key} style={s.riskItem}>
                  <div style={s.riskHead}>
                    <span style={riskIconFor(sev.c, sev.bg)}>
                      <KindIcon size={14} aria-label={t(`kind.${risk.kind}`)} />
                      <span style={s.srOnly}>{t(`severity.${risk.severity}`)}</span>
                    </span>
                    <button
                      type="button"
                      style={s.expandButton}
                      aria-expanded={open}
                      aria-label={`${risk.title}: ${t(open ? "card.collapse" : "card.expand")}`}
                      onClick={() => toggle(key)}
                    >
                      <span style={s.rowTitle}>{risk.title}</span>
                      <Icon.ChevronDown size={14} />
                    </button>
                  </div>
                  {open && <p style={s.explanation}>{risk.explanation}</p>}
                  {target && (
                    <button
                      type="button"
                      style={s.rowButton}
                      aria-label={labelOf(openLabel(target.file, target.line))}
                      onClick={() => onOpenFile(target.file, target.line)}
                    >
                      <span className="mono" style={s.rowRef}>
                        {ref}
                      </span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div style={s.body}>
        <h3 style={s.heading}>{t("card.focus")}</h3>
        {brief.review_focus.length === 0 ? (
          <span style={s.muted}>{t("card.noFocus")}</span>
        ) : (
          <ol style={s.list}>
            {brief.review_focus.map((item, i) => (
              <li key={focusKeys[i]}>
                <button
                  type="button"
                  style={s.rowButton}
                  aria-label={labelOf(openLabel(item.file, item.line))}
                  onClick={() => onOpenFile(item.file, item.line)}
                >
                  <span className="mono" style={s.rowTitle}>{`${item.file}:${item.line}`}</span>
                  <span style={s.rowReason}>{item.reason}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>

      {notes.length > 0 && (
        <ul style={s.notes}>
          {notes.map((n, i) => (
            <li key={noteKeys[i]} style={s.muted}>
              {t(n.key, n.values)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
