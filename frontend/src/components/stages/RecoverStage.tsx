/**
 * Stage 5: Diagnostic Recovery Workspace (`frontend/src/components/stages/RecoverStage.tsx`)
 * ==========================================================================================
 *
 * Overview:
 * Guides the learner through non-judgmental Socratic follow-up probes on
 * priority missing, partial, or misunderstood concepts ("Let's check if you
 * know this idea without the jargon").
 *
 * Capabilities:
 * 1. **Concept Switcher Pills**: Focuses on the 1–2 `priority_probe_concepts`
 *    while allowing clicking between any `lost` / `partial` / `misunderstood`
 *    (or already-recovered) concepts with a `diagnostic_question`.
 * 2. **Voice + Typed Capture**: Reuses `useVoiceRecorder` and an always-visible
 *    textarea, plus a 1-click *"Try Recovery Answer Sample"* button when
 *    probing `update_anomaly` on `db-normalization`.
 * 3. **Hero Visual Moment (`Lost → Recovered`)**: Animates the status flip
 *    (`Lost` → `Recovered`) with teal editorial highlights, verbatim
 *    `follow_up_evidence`, `rationale`, and supportive `feedback`, immediately
 *    updating working concept statuses in `App.tsx`.
 */

import { useMemo, useState } from "react";
import { APP_CONFIG } from "../../config";
import {
  formatElapsedSeconds,
  useVoiceRecorder,
} from "../../hooks/useVoiceRecorder";
import { submitFollowUp } from "../../services/assessmentApi";
import type {
  ConceptEvaluation,
  FollowUpEvaluationResponse,
  ReferenceModel,
} from "../../types/assessment";
import {
  extensionForMime,
  getRecoverableConcepts,
  resolveDiagnosticQuestion,
} from "../../utils/assessmentHelpers";
import { logFunctionCall } from "../../utils/logger";
import { StatusBadge } from "../StatusBadge";

export interface RecoverStageProps {
  referenceModel: ReferenceModel;
  initialEvaluations: ConceptEvaluation[];
  currentEvaluations: ConceptEvaluation[];
  priorityProbeConcepts: string[];
  activeConceptId: string | null;
  followUpHistory: Record<string, FollowUpEvaluationResponse>;
  onSelectConcept: (conceptId: string) => void;
  onFollowUpResult: (
    conceptId: string,
    result: FollowUpEvaluationResponse,
  ) => void;
  onBackToAnalyze: () => void;
  onProceedToReExplain: () => void;
}

interface ProbeResponseComposerProps {
  referenceModel: ReferenceModel;
  conceptEvaluation: ConceptEvaluation;
  baselineStatus: ConceptEvaluation["status"];
  diagnosticQuestion: string;
  existingResult?: FollowUpEvaluationResponse;
  onSubmitted: (result: FollowUpEvaluationResponse) => void;
}

/**
 * Keyed per-concept capture & result card so switching probe tabs resets draft state cleanly.
 */
function ProbeResponseComposer({
  referenceModel,
  conceptEvaluation,
  baselineStatus,
  diagnosticQuestion,
  existingResult,
  onSubmitted,
}: ProbeResponseComposerProps) {
  const [answerText, setAnswerText] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { recorder, startRecording, stopRecording, clearRecording } =
    useVoiceRecorder();

  const isUpdateAnomalyDemo =
    referenceModel.topic_id === APP_CONFIG.heroTopicId &&
    conceptEvaluation.concept_id === APP_CONFIG.heroRecoveryConceptId;

  const hasTyped = answerText.trim().length > 0;
  const hasAudio = Boolean(recorder.audioBlob);
  const canSubmit =
    !isSubmitting && !recorder.isRecording && (hasTyped || hasAudio);

  /**
   * Insert the flagship `update_anomaly` recovery sample answer.
   */
  const handleInsertRecoverySample = () => {
    logFunctionCall("ProbeResponseComposer.handleInsertRecoverySample", {
      conceptId: conceptEvaluation.concept_id,
    });
    setAnswerText(APP_CONFIG.recoveryAnswerSample);
    setSubmitError(null);
  };

  /**
   * Submit the voice and/or typed follow-up answer to `POST /api/diagnose-followup`.
   */
  const handleSubmitProbe = async () => {
    logFunctionCall("ProbeResponseComposer.handleSubmitProbe", {
      topicId: referenceModel.topic_id,
      conceptId: conceptEvaluation.concept_id,
      hasTyped,
      hasAudio,
    });

    if (!hasTyped && !hasAudio) {
      setSubmitError(
        "Record a quick voice answer or type your thought below to check understanding.",
      );
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("topic_id", referenceModel.topic_id);
      formData.append("concept_id", conceptEvaluation.concept_id);
      formData.append("question", diagnosticQuestion);
      formData.append("previous_status", baselineStatus);

      if (hasTyped) {
        formData.append("text_input", answerText.trim());
      }

      if (recorder.audioBlob) {
        const ext = extensionForMime(recorder.mimeType);
        formData.append(
          "audio_file",
          recorder.audioBlob,
          `followup-${conceptEvaluation.concept_id}.${ext}`,
        );
      }

      if (referenceModel.source === "ai_generated") {
        formData.append(
          "custom_reference_json",
          JSON.stringify(referenceModel),
        );
      }

      const result = await submitFollowUp(formData);
      onSubmitted(result);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not evaluate follow-up response. Please try again.";
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isRecoveredHero = existingResult?.updated_status === "recovered";

  return (
    <div className="space-y-5">
      {/* Non-Judgmental Diagnostic Question Card */}
      <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-6 shadow-2xs dark:border-[#2C3E2F] dark:bg-[#141D16]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-wider text-indigo-700 uppercase dark:text-[#A3E635]">
            Let’s check if you know this idea without the jargon
          </span>
          <StatusBadge
            status={conceptEvaluation.status}
            animateRecovered={conceptEvaluation.status === "recovered"}
          />
        </div>

        <h3 className="mt-2 text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F3F6F4]">
          {conceptEvaluation.concept_name}
        </h3>

        <div className="mt-4 rounded-xl border border-indigo-200/70 bg-white p-5 shadow-2xs dark:border-[#1F2B22] dark:bg-[#111713]">
          <p className="font-editorial-serif text-base leading-relaxed text-[#0F172A] italic sm:text-lg dark:text-[#F3F6F4]">
            “{diagnosticQuestion}”
          </p>
        </div>

        <p className="mt-3 text-xs text-[#475569] dark:text-[#94A39B]">
          Answer in plain everyday words—English, Hindi, Marathi, or Hinglish.
          No textbook definition needed.
        </p>
      </div>

      {/* Hero Visual Moment: Lost -> Recovered (or Diagnostic Result Card) */}
      {existingResult && (
        <div
          key={`${existingResult.concept_id}-${existingResult.updated_status}`}
          className={[
            "rounded-xl border border-l-4 p-6 shadow-xs",
            isRecoveredHero
              ? "wgl-recovery-reveal border-[#E2E8F0] border-l-teal-500 bg-teal-50/40 dark:border-[#1F2B22] dark:border-l-teal-400 dark:bg-teal-950/25"
              : "border-[#E2E8F0] border-l-slate-400 bg-white dark:border-[#1F2B22] dark:bg-[#111713]",
          ].join(" ")}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge status={existingResult.previous_status} />
              <span
                aria-hidden="true"
                className="text-sm font-bold text-teal-600 dark:text-teal-400"
              >
                →
              </span>
              <StatusBadge
                status={existingResult.updated_status}
                animateRecovered={isRecoveredHero}
              />
            </div>

            {isRecoveredHero && (
              <span className="rounded-full bg-teal-600 px-3 py-1 text-xs font-semibold text-white dark:bg-teal-500 dark:text-[#0A0F0B]">
                Understanding Recovered!
              </span>
            )}
          </div>

          {existingResult.follow_up_evidence &&
            existingResult.follow_up_evidence.toLowerCase() !==
              "no direct evidence found" && (
              <blockquote className="mt-4 rounded-r border-l-2 border-slate-400 bg-slate-100/80 px-3 py-2 text-xs leading-relaxed text-slate-800 italic sm:text-sm dark:border-[#A3E635]/60 dark:bg-[#162019] dark:text-[#F3F6F4]/90">
                “{existingResult.follow_up_evidence}”
              </blockquote>
            )}

          <p className="mt-3 text-sm leading-relaxed font-medium text-[#0F172A] dark:text-[#F3F6F4]">
            {existingResult.feedback}
          </p>

          <p className="mt-2.5 rounded-lg border border-slate-200/80 bg-white/80 px-3 py-2 text-xs leading-relaxed text-[#475569] dark:border-[#1F2B22] dark:bg-[#162019] dark:text-[#94A39B]">
            <strong className="mr-1.5 font-semibold tracking-wide text-[#64748B] uppercase dark:text-[#6B7C72]">
              Diagnostic note:
            </strong>
            {existingResult.rationale}
          </p>
        </div>
      )}

      {/* Voice + Typed Answer Capture Card */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-2xs dark:border-[#1F2B22] dark:bg-[#111713]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4 dark:border-[#1F2B22]">
          <div>
            <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F3F6F4]">
              {existingResult ? "Try another response" : "Your Answer"}
            </h4>
            <p className="text-xs text-[#475569] dark:text-[#94A39B]">
              Speak briefly or type what would happen in that scenario.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {recorder.isRecording && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-3 py-1 text-xs font-semibold text-[#9F1239] dark:bg-rose-950/60 dark:text-rose-300">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#F43F5E]" />
                {formatElapsedSeconds(recorder.elapsedSeconds)}
              </span>
            )}

            {!recorder.isRecording ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  void startRecording();
                }}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#0F172A] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC] disabled:opacity-50 dark:border-[#2C3E2F] dark:bg-[#162019] dark:text-[#F3F6F4] dark:hover:border-[#A3E635]/60"
              >
                <span className="h-2 w-2 rounded-full bg-[#F43F5E]" />
                {hasAudio ? "Re-record" : "Record Voice Answer"}
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#F43F5E] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#9F1239] dark:bg-rose-950/40 dark:text-rose-300"
              >
                <span className="h-2 w-2 rounded-xs bg-[#F43F5E]" />
                Stop Recording
              </button>
            )}
          </div>
        </div>

        {recorder.audioUrl && !recorder.isRecording && (
          <div className="mt-4 flex flex-col gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:flex-row sm:items-center sm:justify-between dark:border-[#1F2B22] dark:bg-[#162019]">
            <audio
              controls
              src={recorder.audioUrl}
              className="h-9 w-full sm:max-w-md"
            />
            <button
              type="button"
              disabled={isSubmitting}
              onClick={clearRecording}
              className="cursor-pointer self-end text-xs font-medium text-[#475569] underline hover:text-[#9F1239] sm:self-center dark:text-[#94A39B] dark:hover:text-rose-300"
            >
              Remove audio
            </button>
          </div>
        )}

        {recorder.recorderError && (
          <p
            role="status"
            className="mt-3 rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3.5 py-2 text-xs text-[#92400E] dark:bg-amber-950/40 dark:text-amber-300"
          >
            {recorder.recorderError}
          </p>
        )}

        <div className="mt-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={`recovery-answer-${conceptEvaluation.concept_id}`}
              className="text-xs font-semibold text-[#0F172A] dark:text-[#F3F6F4]"
            >
              Or type your answer
            </label>

            {isUpdateAnomalyDemo && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleInsertRecoverySample}
                className="cursor-pointer rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#0F172A] transition hover:border-slate-300 hover:bg-slate-100 disabled:opacity-50 dark:border-[#2C3E2F] dark:bg-[#162019] dark:text-[#A3E635] dark:hover:border-[#A3E635]/60"
              >
                Try Recovery Answer Sample
              </button>
            )}
          </div>

          <textarea
            id={`recovery-answer-${conceptEvaluation.concept_id}`}
            rows={3}
            value={answerText}
            disabled={isSubmitting}
            onChange={(e) => {
              setAnswerText(e.target.value);
              if (submitError) setSubmitError(null);
            }}
            placeholder="Describe in plain words what happens…"
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm leading-relaxed text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F172A] focus:bg-white focus:outline-none dark:border-[#1F2B22] dark:bg-[#162019] dark:text-[#F3F6F4] dark:placeholder:text-[#6B7C72] dark:focus:border-[#A3E635]"
          />
        </div>

        {submitError && (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/5 px-3.5 py-2 text-xs font-medium text-[#9F1239] dark:bg-rose-950/30 dark:text-rose-300"
          >
            {submitError}
          </p>
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => {
              void handleSubmitProbe();
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0F172A] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#A3E635] dark:text-[#0A0F0B] dark:hover:bg-[#bef264]"
          >
            {isSubmitting ? "Checking Intuition…" : "Check My Answer →"}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Render Stage 5 (Diagnostic Recovery Workspace).
 */
export function RecoverStage({
  referenceModel,
  initialEvaluations,
  currentEvaluations,
  priorityProbeConcepts,
  activeConceptId,
  followUpHistory,
  onSelectConcept,
  onFollowUpResult,
  onBackToAnalyze,
  onProceedToReExplain,
}: RecoverStageProps) {
  logFunctionCall("RecoverStage.render", {
    topicId: referenceModel.topic_id,
    activeConceptId,
  });

  const recoverableList = useMemo(
    () =>
      getRecoverableConcepts(
        currentEvaluations,
        priorityProbeConcepts,
        referenceModel,
        followUpHistory,
      ),
    [currentEvaluations, priorityProbeConcepts, referenceModel, followUpHistory],
  );

  const selectedConcept: ConceptEvaluation | null = useMemo(() => {
    if (activeConceptId) {
      const exact = recoverableList.find(
        (c) => c.concept_id === activeConceptId,
      );
      if (exact) return exact;
    }
    return recoverableList[0] ?? null;
  }, [activeConceptId, recoverableList]);

  const initialStatusById = useMemo(
    () => new Map(initialEvaluations.map((ev) => [ev.concept_id, ev.status])),
    [initialEvaluations],
  );

  const prioritySet = useMemo(
    () => new Set(priorityProbeConcepts),
    [priorityProbeConcepts],
  );

  const selectedQuestion = selectedConcept
    ? resolveDiagnosticQuestion(selectedConcept, referenceModel) ||
      "How would you explain the practical consequence of this concept in your own words?"
    : "";

  return (
    <section
      aria-labelledby="recover-stage-heading"
      className="w-full py-6"
    >
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase dark:text-[#6B7C72]">
            Step 5 of 7 · Diagnostic Recovery
          </p>
          <h2
            id="recover-stage-heading"
            className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl dark:text-[#F3F6F4]"
          >
            Recover What Got Lost
          </h2>
        </div>

        <button
          type="button"
          onClick={onBackToAnalyze}
          className="cursor-pointer text-xs font-medium text-[#64748B] underline decoration-[#CBD5E1] underline-offset-2 hover:text-[#0F172A] dark:text-[#94A39B] dark:decoration-[#2C3E2F] dark:hover:text-[#F3F6F4]"
        >
          ← Back to Concept Map
        </button>
      </div>

      {recoverableList.length === 0 || !selectedConcept ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center dark:border-[#1F2B22] dark:bg-[#111713]">
          <p className="text-base font-semibold text-[#0F172A] dark:text-[#F3F6F4]">
            No diagnostic probes needed—your explanation already captured the
            key concepts!
          </p>
          <button
            type="button"
            onClick={onProceedToReExplain}
            className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white dark:bg-[#A3E635] dark:text-[#0A0F0B]"
          >
            Re-Explain Concept →
          </button>
        </div>
      ) : (
        <>
          {/* Concept Selector Tabs */}
          <div
            role="tablist"
            aria-label="Diagnostic concepts"
            className="mb-5 flex flex-wrap gap-2"
          >
            {recoverableList.map((item) => {
              const isSelected = item.concept_id === selectedConcept.concept_id;
              const isPriority = prioritySet.has(item.concept_id);
              return (
                <button
                  key={item.concept_id}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => onSelectConcept(item.concept_id)}
                  className={[
                    "inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition",
                    isSelected
                      ? "border-[#0F172A] bg-[#0F172A] text-white shadow-2xs dark:border-[#A3E635] dark:bg-[#A3E635] dark:text-[#0A0F0B]"
                      : "border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC] dark:border-[#1F2B22] dark:bg-[#111713] dark:text-[#F3F6F4] dark:hover:border-[#2C3E2F] dark:hover:bg-[#162019]",
                  ].join(" ")}
                >
                  <span>{item.concept_name}</span>
                  {isPriority && item.status !== "recovered" && (
                    <span
                      className={`rounded px-1.5 py-0.2 text-[10px] ${
                        isSelected
                          ? "bg-white/20 text-white dark:bg-[#0A0F0B]/15 dark:text-[#0A0F0B]"
                          : "bg-slate-100 text-[#475569] dark:bg-[#162019] dark:text-[#94A39B]"
                      }`}
                    >
                      Priority
                    </span>
                  )}
                  {item.status === "recovered" && (
                    <span className="rounded-full bg-[#0D9488] px-1.5 py-0.2 text-[10px] text-white dark:bg-teal-500 dark:text-[#0A0F0B]">
                      ✓ Recovered
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <ProbeResponseComposer
            key={selectedConcept.concept_id}
            referenceModel={referenceModel}
            conceptEvaluation={selectedConcept}
            baselineStatus={
              initialStatusById.get(selectedConcept.concept_id) ??
              selectedConcept.status
            }
            diagnosticQuestion={selectedQuestion}
            existingResult={followUpHistory[selectedConcept.concept_id]}
            onSubmitted={(result) =>
              onFollowUpResult(selectedConcept.concept_id, result)
            }
          />

          {/* Stage Transition Footer */}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F0] pt-5 dark:border-[#1F2B22]">
            <button
              type="button"
              onClick={onBackToAnalyze}
              className="cursor-pointer rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC] dark:border-[#1F2B22] dark:bg-[#111713] dark:text-[#F3F6F4] dark:hover:border-[#2C3E2F]"
            >
              ← Back to Concept Map
            </button>

            <button
              type="button"
              onClick={onProceedToReExplain}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0F172A] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1E293B] dark:bg-[#A3E635] dark:text-[#0A0F0B] dark:hover:bg-[#bef264]"
            >
              Re-Explain Concept →
            </button>
          </div>
        </>
      )}
    </section>
  );
}
