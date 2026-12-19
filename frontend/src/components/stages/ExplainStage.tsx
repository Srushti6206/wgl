/**
 * Stage 3: Explanation Capture View (`frontend/src/components/stages/ExplainStage.tsx`)
 * =====================================================================================
 *
 * Overview:
 * Invites the learner to explain the selected `ReferenceModel` topic in their
 * own words as if teaching a classmate—explicitly welcoming English, Hindi,
 * Marathi, Hinglish, or mixed speech without penalty for grammar or accent.
 *
 * Capabilities:
 * 1. **Voice Capture (`useVoiceRecorder`)**: Start / Stop controls, pulsing
 *    recording badge, `MM:SS` elapsed timer, `<audio controls>` playback
 *    preview, and graceful inline guidance if microphone permission is denied.
 * 2. **Always-Available Typed Fallback**: Clean textarea right alongside voice
 *    capture, plus a 1-click *"Try Hinglish Demo Sample"* quick-fill button
 *    when `db-normalization` is selected.
 * 3. **Multimodal Submission (`POST /api/evaluate`)**: Submits audio and/or
 *    text (plus `custom_reference_json` for AI-generated custom topics), shows
 *    an editorial analyzing state, and advances to Stage 4 with `EvaluationResponse`.
 */

import { useState } from "react";
import { APP_CONFIG } from "../../config";
import {
  formatElapsedSeconds,
  useVoiceRecorder,
} from "../../hooks/useVoiceRecorder";
import { evaluateExplanation } from "../../services/assessmentApi";
import type {
  EvaluationResponse,
  ReferenceModel,
} from "../../types/assessment";
import { extensionForMime } from "../../utils/assessmentHelpers";
import { logFunctionCall } from "../../utils/logger";

export interface ExplainSubmissionSnapshot {
  textInput: string;
  audioBlob: Blob | null;
  evaluation: EvaluationResponse;
}

export interface ExplainStageProps {
  referenceModel: ReferenceModel;
  initialText?: string;
  initialAudioBlob?: Blob | null;
  onBackToTopics: () => void;
  onEvaluationComplete: (snapshot: ExplainSubmissionSnapshot) => void;
}

/**
 * Render Stage 3 (Voice & Multilingual Text Explanation Capture).
 */
export function ExplainStage({
  referenceModel,
  initialText = "",
  initialAudioBlob = null,
  onBackToTopics,
  onEvaluationComplete,
}: ExplainStageProps) {
  const [textInput, setTextInput] = useState<string>(initialText);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { recorder, startRecording, stopRecording, clearRecording } =
    useVoiceRecorder(initialAudioBlob);

  const isHeroNormalization =
    referenceModel.topic_id === APP_CONFIG.heroTopicId;
  const hasTypedContent = textInput.trim().length > 0;
  const hasRecordedAudio = Boolean(recorder.audioBlob);
  const canAnalyze =
    !isSubmitting &&
    !recorder.isRecording &&
    (hasTypedContent || hasRecordedAudio);

  /**
   * Populate the Hinglish hero demo sample into the typed textarea.
   */
  const handleInsertHinglishSample = () => {
    logFunctionCall("ExplainStage.handleInsertHinglishSample", {
      topicId: referenceModel.topic_id,
    });
    setTextInput(APP_CONFIG.hinglishDemoSample);
    setSubmitError(null);
  };

  /**
   * Build `FormData` and submit the learner's explanation to `POST /api/evaluate`.
   */
  const handleAnalyzeExplanation = async () => {
    logFunctionCall("ExplainStage.handleAnalyzeExplanation", {
      topicId: referenceModel.topic_id,
      hasTypedContent,
      hasRecordedAudio,
    });

    if (!hasTypedContent && !hasRecordedAudio) {
      setSubmitError(
        "Please record a voice explanation or type your explanation before analyzing.",
      );
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("topic_id", referenceModel.topic_id);

      if (hasTypedContent) {
        formData.append("text_input", textInput.trim());
      }

      if (recorder.audioBlob) {
        const ext = extensionForMime(recorder.mimeType);
        formData.append(
          "audio_file",
          recorder.audioBlob,
          `explanation.${ext}`,
        );
      }

      if (referenceModel.source === "ai_generated") {
        formData.append(
          "custom_reference_json",
          JSON.stringify(referenceModel),
        );
      }

      const evaluation = await evaluateExplanation(formData);
      onEvaluationComplete({
        textInput: textInput.trim(),
        audioBlob: recorder.audioBlob,
        evaluation,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Evaluation failed. Please check backend connectivity and try again.";
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="explain-stage-heading"
      className="w-full py-6"
    >
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase dark:text-[#6B7C72]">
            Step 3 of 7 · Initial Teach-Back
          </p>
          <h2
            id="explain-stage-heading"
            className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl dark:text-[#F3F6F4]"
          >
            Explain {referenceModel.topic_name}
          </h2>
        </div>
        <button
          type="button"
          disabled={isSubmitting || recorder.isRecording}
          onClick={onBackToTopics}
          className="cursor-pointer text-xs font-medium text-[#64748B] underline decoration-[#CBD5E1] underline-offset-2 hover:text-[#0F172A] disabled:opacity-50 dark:text-[#94A39B] dark:decoration-[#2C3E2F] dark:hover:text-[#F3F6F4]"
        >
          ← Change topic
        </button>
      </div>

      {/* Pedagogical Prompt Card */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-2xs dark:border-[#1F2B22] dark:bg-[#111713]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase dark:text-[#A3E635]">
            Your Teach-Back Prompt
          </span>
          <span className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-xs text-[#475569] dark:border-[#1F2B22] dark:bg-[#162019] dark:text-[#94A39B]">
            {referenceModel.concepts.length} concept anchors ·{" "}
            <span className="capitalize">{referenceModel.level}</span>
          </span>
        </div>

        <p className="mt-3 text-base leading-relaxed text-[#0F172A] dark:text-[#F3F6F4]">
          Explain <strong>{referenceModel.topic_name}</strong> out loud—or in
          writing—as if you are helping a classmate truly understand{" "}
          <em>what it is, why we need it, what goes wrong without it,</em> and{" "}
          <em>how it works</em>.
        </p>

        <p className="mt-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs text-[#475569] dark:border-[#1F2B22] dark:bg-[#162019] dark:text-[#94A39B]">
          <strong className="font-semibold text-[#0F172A] dark:text-[#F3F6F4]">
            Speak naturally:
          </strong>{" "}
          English, Hindi, Marathi, Hinglish, or mixed language welcome — no
          penalty for grammar, accent, or informal phrasing.
        </p>
      </div>

      {/* Voice + Typed Capture Grid */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Voice Recording Card */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-2xs dark:border-[#1F2B22] dark:bg-[#111713]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F3F6F4]">
              1. Voice Explanation (Primary)
            </h3>
            <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A39B]">
              Record 20–90 seconds explaining the topic in your own words.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {recorder.isRecording && (
              <span className="inline-flex items-center gap-2 rounded-full border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-3 py-1 text-xs font-semibold text-[#9F1239] dark:bg-rose-950/60 dark:text-rose-300">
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
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-50 dark:border dark:border-[#2C3E2F] dark:bg-[#162019] dark:text-[#F3F6F4] dark:hover:border-[#A3E635]/60"
              >
                <span className="h-2 w-2 rounded-full bg-[#F43F5E]" />
                {hasRecordedAudio ? "Re-record Voice" : "Start Recording"}
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#F43F5E] bg-white px-4 py-2 text-xs font-semibold text-[#9F1239] transition hover:bg-[#F43F5E]/5 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <span className="h-2 w-2 rounded-xs bg-[#F43F5E]" />
                Stop Recording
              </button>
            )}
          </div>
        </div>

        {recorder.audioUrl && !recorder.isRecording && (
          <div className="mt-4 flex flex-col gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-[#1F2B22] dark:bg-[#162019]">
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
              Remove recording
            </button>
          </div>
        )}

        {recorder.recorderError && (
          <p
            role="status"
            className="mt-3 rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3.5 py-2.5 text-xs text-[#92400E] dark:bg-amber-950/40 dark:text-amber-300"
          >
            {recorder.recorderError}
          </p>
        )}
      </div>

        {/* Typed Fallback Card */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-2xs dark:border-[#1F2B22] dark:bg-[#111713]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <label
              htmlFor="typed-explanation-input"
              className="block text-sm font-semibold text-[#0F172A] dark:text-[#F3F6F4]"
            >
              2. Typed Explanation (Always-Available Fallback)
            </label>
            <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A39B]">
              Type in English, Hinglish, Hindi, or Marathi—or supplement your
              voice recording.
            </p>
          </div>

          {isHeroNormalization && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleInsertHinglishSample}
              className="cursor-pointer rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#0F172A] transition hover:border-slate-300 hover:bg-slate-100 disabled:opacity-50 dark:border-[#2C3E2F] dark:bg-[#162019] dark:text-[#A3E635] dark:hover:border-[#A3E635]/60"
            >
              Try Hinglish Demo Sample
            </button>
          )}
        </div>

        <textarea
          id="typed-explanation-input"
          rows={4}
          value={textInput}
          disabled={isSubmitting}
          onChange={(e) => {
            setTextInput(e.target.value);
            if (submitError) {
              setSubmitError(null);
            }
          }}
          placeholder="Write how you would explain this topic to a classmate…"
          className="mt-3 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm leading-relaxed text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F172A] focus:bg-white focus:outline-none dark:border-[#1F2B22] dark:bg-[#162019] dark:text-[#F3F6F4] dark:placeholder:text-[#6B7C72] dark:focus:border-[#A3E635]"
        />
        </div>
      </div>

      {submitError && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-[#F43F5E]/30 bg-[#F43F5E]/5 px-4 py-3 text-xs font-medium text-[#9F1239] dark:bg-rose-950/30 dark:text-rose-300"
        >
          {submitError}
        </div>
      )}

      {/* Primary Analyze Action */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs text-[#475569] dark:text-[#94A39B]">
          {recorder.isRecording ? (
            <span className="font-medium text-[#9F1239] dark:text-rose-300">
              Stop recording above when finished to enable analysis.
            </span>
          ) : isSubmitting ? (
            <span className="font-medium text-[#0F172A] dark:text-[#A3E635]">
              Analyzing conceptual coverage &amp; grounding verbatim quotes with
              Gemini…
            </span>
          ) : (
            <span>
              Ready when at least a voice clip or typed explanation is provided.
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={!canAnalyze}
          onClick={() => {
            void handleAnalyzeExplanation();
          }}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0F172A] px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#A3E635] dark:text-[#0A0F0B] dark:hover:bg-[#bef264]"
        >
          {isSubmitting ? "Analyzing Explanation…" : "Analyze My Explanation →"}
        </button>
      </div>
    </section>
  );
}
