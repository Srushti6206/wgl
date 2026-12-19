/**
 * Stage 6: Re-Explanation Workspace (`frontend/src/components/stages/ReExplainStage.tsx`)
 * =======================================================================================
 *
 * Overview:
 * Invites the learner to deliver a cohesive, improved second teach-back pass
 * weaving together what they already knew with the concepts they just recovered
 * in Stage 5.
 *
 * Capabilities:
 * 1. **Concept Weave Reminder Strip**: Highlights concepts marked **Recovered**
 *    (in teal `#0D9488`) alongside any concepts **Still Missing / Partial** so
 *    the student knows what to incorporate without reading from a script.
 * 2. **Expandable Initial Reference**: Lets the student toggle their original
 *    `initialTranscript` for self-reflection.
 * 3. **Voice + Typed Capture**: Reuses `useVoiceRecorder` and an always-visible
 *    textarea (plus an optional *"Try Revised Demo Sample"* helper on
 *    `db-normalization`).
 * 4. **Two-Step Evaluation & Comparison (`POST /api/evaluate` -> `POST /api/compare`)**:
 *    Evaluates the revised explanation, immediately computes the deterministic
 *    before-and-after comparison against the immutable `initialEvaluations`,
 *    and advances to Stage 7 (`CompareStage`).
 */

import { useMemo, useState } from "react";
import { APP_CONFIG } from "../../config";
import {
  formatElapsedSeconds,
  useVoiceRecorder,
} from "../../hooks/useVoiceRecorder";
import {
  compareExplanations,
  evaluateExplanation,
} from "../../services/assessmentApi";
import type {
  ComparisonResponse,
  ConceptEvaluation,
  EvaluationResponse,
  ReferenceModel,
} from "../../types/assessment";
import { extensionForMime } from "../../utils/assessmentHelpers";
import { logFunctionCall } from "../../utils/logger";
import { StatusBadge } from "../StatusBadge";

export interface ReExplainCompletionSnapshot {
  revisedText: string;
  revisedAudioBlob: Blob | null;
  revisedEvaluation: EvaluationResponse;
  comparison: ComparisonResponse;
}

export interface ReExplainStageProps {
  referenceModel: ReferenceModel;
  initialTranscript: string;
  initialEvaluations: ConceptEvaluation[];
  currentEvaluations: ConceptEvaluation[];
  initialRevisedText?: string;
  initialRevisedAudioBlob?: Blob | null;
  onBackToAnalyze: () => void;
  onReExplainComplete: (snapshot: ReExplainCompletionSnapshot) => void;
}

type SubmissionPhase = "idle" | "evaluating" | "comparing";

/**
 * Render Stage 6 (Cohesive Re-Explanation Capture & Automatic Comparison Handoff).
 */
export function ReExplainStage({
  referenceModel,
  initialTranscript,
  initialEvaluations,
  currentEvaluations,
  initialRevisedText = "",
  initialRevisedAudioBlob = null,
  onBackToAnalyze,
  onReExplainComplete,
}: ReExplainStageProps) {
  const [revisedText, setRevisedText] = useState<string>(initialRevisedText);
  const [showInitialTranscript, setShowInitialTranscript] =
    useState<boolean>(false);
  const [phase, setPhase] = useState<SubmissionPhase>("idle");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { recorder, startRecording, stopRecording, clearRecording } =
    useVoiceRecorder(initialRevisedAudioBlob);

  const isSubmitting = phase !== "idle";
  const hasTyped = revisedText.trim().length > 0;
  const hasAudio = Boolean(recorder.audioBlob);
  const canSubmit =
    !isSubmitting && !recorder.isRecording && (hasTyped || hasAudio);

  const isHeroNormalization =
    referenceModel.topic_id === APP_CONFIG.heroTopicId;

  const { recoveredConcepts, missingOrPartialConcepts } = useMemo(() => {
    const recovered = currentEvaluations.filter(
      (ev) => ev.status === "recovered",
    );
    const missing = currentEvaluations.filter(
      (ev) =>
        ev.status === "lost" ||
        ev.status === "misunderstood" ||
        ev.status === "partial",
    );
    return {
      recoveredConcepts: recovered,
      missingOrPartialConcepts: missing,
    };
  }, [currentEvaluations]);

  /**
   * Insert the revised Hinglish/English sample for `db-normalization`.
   */
  const handleInsertRevisedSample = () => {
    logFunctionCall("ReExplainStage.handleInsertRevisedSample", {
      topicId: referenceModel.topic_id,
    });
    setRevisedText(APP_CONFIG.revisedDemoSample);
    setSubmitError(null);
  };

  /**
   * Evaluate the revised explanation (`POST /api/evaluate`) and immediately
   * compute before/after comparison (`POST /api/compare`).
   */
  const handleSubmitReExplanation = async () => {
    logFunctionCall("ReExplainStage.handleSubmitReExplanation", {
      topicId: referenceModel.topic_id,
      hasTyped,
      hasAudio,
    });

    if (!hasTyped && !hasAudio) {
      setSubmitError(
        "Please record or type your revised explanation before comparing.",
      );
      return;
    }

    setSubmitError(null);
    setPhase("evaluating");

    try {
      const formData = new FormData();
      formData.append("topic_id", referenceModel.topic_id);

      if (hasTyped) {
        formData.append("text_input", revisedText.trim());
      }

      if (recorder.audioBlob) {
        const ext = extensionForMime(recorder.mimeType);
        formData.append(
          "audio_file",
          recorder.audioBlob,
          `revised-explanation.${ext}`,
        );
      }

      const customRefJson =
        referenceModel.source === "ai_generated"
          ? JSON.stringify(referenceModel)
          : null;

      if (customRefJson) {
        formData.append("custom_reference_json", customRefJson);
      }

      const revisedEvaluation = await evaluateExplanation(formData);

      setPhase("comparing");
      const comparison = await compareExplanations({
        topic_id: referenceModel.topic_id,
        initial_evaluations: initialEvaluations,
        revised_evaluations: revisedEvaluation.evaluations,
        initial_transcript: initialTranscript,
        revised_transcript: revisedEvaluation.transcript_or_input,
        custom_reference_json: customRefJson,
      });

      onReExplainComplete({
        revisedText: revisedText.trim(),
        revisedAudioBlob: recorder.audioBlob,
        revisedEvaluation,
        comparison,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Re-explanation evaluation or comparison failed. Please try again.";
      setSubmitError(msg);
    } finally {
      setPhase("idle");
    }
  };

  return (
    <section
      aria-labelledby="re-explain-stage-heading"
      className="mx-auto max-w-3xl py-6"
    >
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#475569] uppercase">
            Step 6 of 7 · Cohesive Re-Explanation
          </p>
          <h2
            id="re-explain-stage-heading"
            className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl"
          >
            Put It All Together — {referenceModel.topic_name}
          </h2>
        </div>

        <button
          type="button"
          disabled={isSubmitting || recorder.isRecording}
          onClick={onBackToAnalyze}
          className="cursor-pointer text-xs font-medium text-[#475569] underline decoration-[#CBD5E1] underline-offset-2 hover:text-[#0F172A] disabled:opacity-50"
        >
          ← Back to Concept Map
        </button>
      </div>

      {/* Compact Reminder Strip: Recovered + Still Missing Concepts */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold tracking-wider text-[#0F172A] uppercase">
            Concepts to Weave Into Your Improved Explanation
          </h3>
          <button
            type="button"
            aria-expanded={showInitialTranscript}
            onClick={() => setShowInitialTranscript((prev) => !prev)}
            className="cursor-pointer text-xs font-medium text-[#475569] underline decoration-[#CBD5E1] underline-offset-2 hover:text-[#0F172A]"
          >
            {showInitialTranscript
              ? "Hide First Explanation ↑"
              : "View First Explanation ↓"}
          </button>
        </div>

        {recoveredConcepts.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-medium text-[#115E59]">
              Newly recovered in follow-up (include these explicitly now):
            </p>
            <div className="flex flex-wrap gap-2">
              {recoveredConcepts.map((ev) => (
                <span
                  key={ev.concept_id}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#0D9488]/30 bg-[#0D9488]/8 px-3 py-1 text-xs font-medium text-[#0F172A]"
                >
                  <span>{ev.concept_name}</span>
                  <StatusBadge status="recovered" />
                </span>
              ))}
            </div>
          </div>
        )}

        {missingOrPartialConcepts.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-medium text-[#475569]">
              Still missing or partial from earlier:
            </p>
            <div className="flex flex-wrap gap-2">
              {missingOrPartialConcepts.map((ev) => (
                <span
                  key={ev.concept_id}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-medium text-[#0F172A]"
                >
                  <span>{ev.concept_name}</span>
                  <StatusBadge status={ev.status} />
                </span>
              ))}
            </div>
          </div>
        )}

        {recoveredConcepts.length === 0 &&
          missingOrPartialConcepts.length === 0 && (
            <p className="mt-3 text-xs text-[#475569]">
              All concept anchors were addressed—record a crisp, polished summary
              pass in your preferred language.
            </p>
          )}

        {showInitialTranscript && (
          <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs text-[#475569]">
            <p className="mb-1 font-semibold text-[#0F172A]">
              Your Initial Explanation (Stage 3):
            </p>
            <p className="italic">“{initialTranscript}”</p>
          </div>
        )}
      </div>

      {/* Voice Capture Card */}
      <div className="mt-5 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">
              1. Voice Re-Explanation (Primary)
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Explain the full concept naturally—English, Hindi, Marathi, or
              Hinglish welcome.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {recorder.isRecording && (
              <span className="inline-flex items-center gap-2 rounded-full border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-3 py-1 text-xs font-semibold text-[#9F1239]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#F43F5E]" />
                Recording · {formatElapsedSeconds(recorder.elapsedSeconds)}
              </span>
            )}

            {!recorder.isRecording ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  void startRecording();
                }}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1E293B] disabled:opacity-50"
              >
                <span className="h-2 w-2 rounded-full bg-[#F43F5E]" />
                {hasAudio ? "Re-record Voice" : "Start Recording"}
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#F43F5E] bg-white px-4 py-2 text-xs font-semibold text-[#9F1239]"
              >
                <span className="h-2 w-2 rounded-xs bg-[#F43F5E]" />
                Stop Recording
              </button>
            )}
          </div>
        </div>

        {recorder.audioUrl && !recorder.isRecording && (
          <div className="mt-4 flex flex-col gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <audio
              controls
              src={recorder.audioUrl}
              className="h-9 w-full sm:max-w-md"
            />
            <button
              type="button"
              disabled={isSubmitting}
              onClick={clearRecording}
              className="cursor-pointer self-end text-xs font-medium text-[#475569] underline hover:text-[#9F1239] sm:self-center"
            >
              Remove recording
            </button>
          </div>
        )}

        {recorder.recorderError && (
          <p
            role="status"
            className="mt-3 rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3.5 py-2.5 text-xs text-[#92400E]"
          >
            {recorder.recorderError}
          </p>
        )}
      </div>

      {/* Typed Fallback Card */}
      <div className="mt-5 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <label
              htmlFor="revised-explanation-input"
              className="block text-sm font-semibold text-[#0F172A]"
            >
              2. Typed Re-Explanation (Always-Available Fallback)
            </label>
            <p className="mt-0.5 text-xs text-[#475569]">
              Include both the core definition and what goes wrong (anomalies /
              failures) without it.
            </p>
          </div>

          {isHeroNormalization && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleInsertRevisedSample}
              className="cursor-pointer rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#0F172A] transition hover:border-slate-300 hover:bg-slate-100 disabled:opacity-50"
            >
              Try Revised Demo Sample
            </button>
          )}
        </div>

        <textarea
          id="revised-explanation-input"
          rows={5}
          value={revisedText}
          disabled={isSubmitting}
          onChange={(e) => {
            setRevisedText(e.target.value);
            if (submitError) setSubmitError(null);
          }}
          placeholder="Deliver your complete, updated explanation in your own words…"
          className="mt-3 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm leading-relaxed text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F172A] focus:bg-white focus:outline-none"
        />
      </div>

      {submitError && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-[#F43F5E]/30 bg-[#F43F5E]/5 px-4 py-3 text-xs font-medium text-[#9F1239]"
        >
          {submitError}
        </div>
      )}

      {/* Submit & Compare CTA */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs text-[#475569]">
          {recorder.isRecording ? (
            <span className="font-medium text-[#9F1239]">
              Stop recording above to enable comparison.
            </span>
          ) : phase === "evaluating" ? (
            <span className="font-medium text-[#0F172A]">
              Step 1 of 2 · Evaluating your revised explanation with Gemini…
            </span>
          ) : phase === "comparing" ? (
            <span className="font-medium text-[#0F172A]">
              Step 2 of 2 · Computing deterministic before/after progress…
            </span>
          ) : (
            <span>
              We’ll compare your first pass directly against this revised
              explanation.
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={!canSubmit}
          onClick={() => {
            void handleSubmitReExplanation();
          }}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0F172A] px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isSubmitting
            ? "Evaluating & Comparing…"
            : "Compare Before & After →"}
        </button>
      </div>
    </section>
  );
}
