/**
 * Stage 2: Topic Selection View (`frontend/src/components/stages/TopicStage.tsx`)
 * ===============================================================================
 *
 * Overview:
 * Fetches curated seed topics from `GET /api/topics` (`Database Normalization`
 * highlighted as the recommended demo topic, alongside `ACID Properties` and
 * `OS Deadlocks`) and provides a lightweight **Custom Topic** generator calling
 * `POST /api/topics/custom`. Selecting or generating a topic resolves its full
 * `ReferenceModel` and advances the learner to Stage 3 (`ExplainStage`).
 *
 * Use Cases:
 * 1. Instant Curated Selection: Loads vetted CS rubrics in one click with zero
 *    LLM latency (`GET /api/topics/{topic_id}`).
 * 2. Custom Study Topics: Lets learners type any STEM/CS concept to generate a
 *    structured `ReferenceModel` via Gemini, with clear loading and error states.
 */

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { APP_CONFIG } from "../../config";
import {
  fetchTopicModel,
  fetchTopics,
  generateCustomTopic,
} from "../../services/assessmentApi";
import type { ReferenceModel, TopicSummary } from "../../types/assessment";
import { logFunctionCall } from "../../utils/logger";

export interface TopicStageProps {
  selectedModel: ReferenceModel | null;
  onSelectTopicModel: (model: ReferenceModel) => void;
}

const TOPIC_DESCRIPTIONS: Record<string, string> = {
  "db-normalization":
    "Decomposing wide relational tables, reducing redundancy, functional dependencies, and preventing update/insertion/deletion anomalies.",
  "acid-properties":
    "Atomicity, Consistency, Isolation, and Durability guarantees across concurrent transactions and crash recovery.",
  "os-deadlocks":
    "Mutual exclusion, hold and wait, no preemption, circular wait, and deadlock prevention vs. avoidance strategies.",
};

/**
 * Render Stage 2 (Topic Selection & Custom Topic Generation).
 */
export function TopicStage({
  selectedModel,
  onSelectTopicModel,
}: TopicStageProps) {
  const [topics, setTopics] = useState<TopicSummary[]>([]);
  const [isLoadingList, setIsLoadingList] = useState<boolean>(true);
  const [listError, setListError] = useState<string | null>(null);

  const [loadingSeedId, setLoadingSeedId] = useState<string | null>(null);
  const [seedError, setSeedError] = useState<string | null>(null);

  const [customTopicName, setCustomTopicName] = useState<string>("");
  const [customLevel, setCustomLevel] = useState<string>(
    APP_CONFIG.defaultAcademicLevel,
  );
  const [isGeneratingCustom, setIsGeneratingCustom] = useState<boolean>(false);
  const [customError, setCustomError] = useState<string | null>(null);

  /**
   * Load the curated seed topic list from `GET /api/topics`.
   */
  const loadTopics = useCallback(async () => {
    logFunctionCall("TopicStage.loadTopics");
    setIsLoadingList(true);
    setListError(null);
    try {
      const items = await fetchTopics();
      setTopics(items);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not load seed topics from backend.";
      setListError(msg);
    } finally {
      setIsLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadTopics();
  }, [loadTopics]);

  /**
   * Fetch the full `ReferenceModel` for a clicked seed card and advance to Stage 3.
   */
  const handleSelectSeed = async (topicId: string) => {
    logFunctionCall("TopicStage.handleSelectSeed", { topicId });
    setSeedError(null);
    setLoadingSeedId(topicId);
    try {
      const model = await fetchTopicModel(topicId);
      onSelectTopicModel(model);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to load topic rubric.";
      setSeedError(msg);
    } finally {
      setLoadingSeedId(null);
    }
  };

  /**
   * Generate a custom `ReferenceModel` via `POST /api/topics/custom` and advance to Stage 3.
   */
  const handleGenerateCustomTopic = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = customTopicName.trim();
    logFunctionCall("TopicStage.handleGenerateCustomTopic", {
      topicName: trimmed,
      level: customLevel,
    });

    if (!trimmed) {
      setCustomError("Please enter a topic name (e.g., Binary Search Trees or TCP 3-Way Handshake).");
      return;
    }

    setCustomError(null);
    setIsGeneratingCustom(true);
    try {
      const generatedModel = await generateCustomTopic(trimmed, customLevel);
      onSelectTopicModel(generatedModel);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not generate custom topic model.";
      setCustomError(msg);
    } finally {
      setIsGeneratingCustom(false);
    }
  };

  const isBusy = Boolean(loadingSeedId) || isGeneratingCustom;

  return (
    <section aria-labelledby="topic-stage-heading" className="w-full py-6">
      <div className="mb-7">
        <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase dark:text-[#6B7C72]">
          Step 2 of 7 · Topic Selection
        </p>
        <h2
          id="topic-stage-heading"
          className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl dark:text-[#F3F6F4]"
        >
          Choose a concept to explain
        </h2>
        <p className="mt-1.5 text-sm text-[#475569] dark:text-[#94A39B]">
          Pick a curated computer science rubric below or generate a structured
          reference model for any topic you are studying.
        </p>
      </div>

      {isLoadingList && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((placeholder) => (
            <div
              key={placeholder}
              className="h-44 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1F2B22] dark:bg-[#111713]"
            />
          ))}
        </div>
      )}

      {!isLoadingList && listError && (
        <div className="rounded-xl border border-[#F43F5E]/30 bg-white p-6 dark:bg-[#111713]">
          <p className="text-sm font-medium text-[#9F1239] dark:text-rose-300">
            Unable to load topics: {listError}
          </p>
          <p className="mt-1 text-xs text-[#475569] dark:text-[#94A39B]">
            Ensure the FastAPI backend is running on{" "}
            <code className="font-mono">{APP_CONFIG.apiBaseUrl}</code>.
          </p>
          <button
            type="button"
            onClick={() => {
              void loadTopics();
            }}
            className="mt-4 cursor-pointer rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-100 dark:border-[#1F2B22] dark:bg-[#162019] dark:text-[#F3F6F4] dark:hover:border-[#2C3E2F]"
          >
            Retry loading topics
          </button>
        </div>
      )}

      {!isLoadingList && !listError && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {topics.map((topic) => {
            const isHero = topic.topic_id === APP_CONFIG.heroTopicId;
            const isSelected = selectedModel?.topic_id === topic.topic_id;
            const isThisLoading = loadingSeedId === topic.topic_id;

            return (
              <button
                key={topic.topic_id}
                type="button"
                disabled={isBusy}
                onClick={() => {
                  void handleSelectSeed(topic.topic_id);
                }}
                className={[
                  "group flex cursor-pointer flex-col justify-between rounded-xl border bg-white p-5 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A] dark:bg-[#111713] dark:focus-visible:ring-[#A3E635]",
                  isHero
                    ? "border-[#0F172A] ring-1 ring-[#0F172A]/10 shadow-xs dark:border-[#A3E635]/60 dark:ring-[#A3E635]/20"
                    : isSelected
                      ? "border-[#0F172A]/60 shadow-xs dark:border-[#A3E635]/40"
                      : "border-[#E2E8F0] hover:border-slate-400 dark:border-[#1F2B22] dark:hover:border-[#2C3E2F]",
                  isBusy ? "opacity-60 cursor-not-allowed" : "",
                ].join(" ")}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#64748B] capitalize dark:text-[#6B7C72]">
                      {topic.level} · {topic.concept_count} concepts
                    </span>
                    {isHero && (
                      <span className="rounded-full bg-[#0F172A] px-2.5 py-0.5 text-[11px] font-semibold text-white dark:bg-[#A3E635] dark:text-[#0A0F0B]">
                        Recommended Demo
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 text-base font-bold text-[#0F172A] group-hover:underline dark:text-[#F3F6F4]">
                    {topic.topic_name}
                  </h3>

                  <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-[#94A39B]">
                    {TOPIC_DESCRIPTIONS[topic.topic_id] ||
                      "Curated reference rubric with diagnostic recovery questions."}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs font-semibold text-[#0F172A] dark:border-[#1F2B22] dark:text-[#A3E635]">
                  <span>
                    {isThisLoading ? "Loading rubric…" : "Select topic"}
                  </span>
                  <span aria-hidden="true">→</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {seedError && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/5 px-4 py-2.5 text-xs font-medium text-[#9F1239] dark:bg-rose-950/30 dark:text-rose-300"
        >
          {seedError}
        </p>
      )}

      {/* Custom Topic Generator */}
      <div className="mt-8 rounded-xl border border-[#E2E8F0] bg-white p-6 dark:border-[#1F2B22] dark:bg-[#111713]">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F3F6F4]">
            Or study a custom topic
          </h3>
          <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A39B]">
            Gemini builds a tailored 5–7 concept reference rubric and Socratic
            follow-up questions on the fly.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            void handleGenerateCustomTopic(e);
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            value={customTopicName}
            onChange={(e) => {
              setCustomTopicName(e.target.value);
              if (customError) {
                setCustomError(null);
              }
            }}
            disabled={isBusy}
            placeholder="e.g., TCP Three-Way Handshake, Mitosis, CAP Theorem…"
            aria-label="Custom topic name"
            className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F172A] focus:bg-white focus:outline-none dark:border-[#1F2B22] dark:bg-[#162019] dark:text-[#F3F6F4] dark:placeholder:text-[#6B7C72] dark:focus:border-[#A3E635] dark:focus:bg-[#162019]"
          />

          <select
            value={customLevel}
            onChange={(e) => setCustomLevel(e.target.value)}
            disabled={isBusy}
            aria-label="Academic level"
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#0F172A] focus:bg-white focus:outline-none dark:border-[#1F2B22] dark:bg-[#162019] dark:text-[#F3F6F4] dark:focus:border-[#A3E635]"
          >
            <option value="high_school">High School</option>
            <option value="undergraduate">Undergraduate</option>
            <option value="interview_prep">Interview Prep</option>
          </select>

          <button
            type="submit"
            disabled={isBusy}
            className="cursor-pointer rounded-lg border border-[#0F172A] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition hover:bg-[#0F172A] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#A3E635]/60 dark:bg-[#162019] dark:text-[#A3E635] dark:hover:bg-[#A3E635] dark:hover:text-[#0A0F0B]"
          >
            {isGeneratingCustom ? "Generating Rubric…" : "Use Custom Topic →"}
          </button>
        </form>

        {isGeneratingCustom && (
          <p className="mt-3 text-xs text-[#475569] dark:text-[#94A39B]">
            Designing core &amp; supporting concept anchors via Gemini…
          </p>
        )}

        {customError && (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/5 px-3.5 py-2 text-xs font-medium text-[#9F1239] dark:bg-rose-950/30 dark:text-rose-300"
          >
            {customError}
          </p>
        )}
      </div>
    </section>
  );
}
