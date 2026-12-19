/**
 * Guided 7-Stage Teach-Back Workspace (`frontend/src/App.tsx`)
 * ============================================================
 *
 * Overview:
 * Root React component orchestrating the complete 7-stage learning loop for
 * **What Got Lost?**:
 * `Landing → Topic → Explain → Analyze → Recover → Re-explain → Compare`.
 *
 * State Architecture:
 * - `selectedModel`: Active `ReferenceModel` (seed or AI-generated custom topic).
 * - `initialEvaluation`: Immutable Stage 3 `EvaluationResponse` snapshot used
 *   as the ground-truth "Before" baseline for Stage 7 (`POST /api/compare`).
 * - `currentEvaluations`: Working `ConceptEvaluation[]` mutated live during
 *   Stage 5 (`RecoverStage`) as concepts flip `Lost → Recovered`.
 * - `followUpHistory`: Map of `concept_id -> FollowUpEvaluationResponse` from
 *   Stage 5 diagnostic probes.
 * - `revisedEvaluation` & `comparison`: Stage 6 re-explanation evaluation and
 *   Stage 7 deterministic before/after `ComparisonResponse`.
 */

import { useMemo, useState } from "react";
import { StageStepper } from "./components/StageStepper";
import { AnalyzeStage } from "./components/stages/AnalyzeStage";
import { CompareStage } from "./components/stages/CompareStage";
import {
  ExplainStage,
  type ExplainSubmissionSnapshot,
} from "./components/stages/ExplainStage";
import { LandingStage } from "./components/stages/LandingStage";
import { RecoverStage } from "./components/stages/RecoverStage";
import {
  ReExplainStage,
  type ReExplainCompletionSnapshot,
} from "./components/stages/ReExplainStage";
import { TopicStage } from "./components/stages/TopicStage";
import { useBackendHealth } from "./hooks/useBackendHealth";
import { useTheme } from "./hooks/useTheme";
import type {
  ComparisonResponse,
  ConceptEvaluation,
  EvaluationResponse,
  FollowUpEvaluationResponse,
  LearningStageId,
  ReferenceModel,
} from "./types/assessment";
import { logFunctionCall } from "./utils/logger";

/**
 * Render the complete 7-stage What Got Lost? workspace.
 */
export function App() {
  const { connection, refreshHealth } = useBackendHealth();
  const { theme, toggleTheme } = useTheme();

  const [currentStage, setCurrentStage] = useState<LearningStageId>("landing");
  const [completedStages, setCompletedStages] = useState<Set<LearningStageId>>(
    () => new Set<LearningStageId>(),
  );

  const [selectedModel, setSelectedModel] = useState<ReferenceModel | null>(
    null,
  );

  // Stage 3 & 4 immutable baseline + live working evaluations
  const [initialText, setInitialText] = useState<string>("");
  const [initialAudioBlob, setInitialAudioBlob] = useState<Blob | null>(null);
  const [initialEvaluation, setInitialEvaluation] =
    useState<EvaluationResponse | null>(null);
  const [currentEvaluations, setCurrentEvaluations] = useState<
    ConceptEvaluation[]
  >([]);

  // Stage 5 diagnostic recovery state
  const [activeRecoveryConceptId, setActiveRecoveryConceptId] = useState<
    string | null
  >(null);
  const [followUpHistory, setFollowUpHistory] = useState<
    Record<string, FollowUpEvaluationResponse>
  >({});

  // Stage 6 & 7 re-explanation and comparison state
  const [revisedText, setRevisedText] = useState<string>("");
  const [revisedAudioBlob, setRevisedAudioBlob] = useState<Blob | null>(null);
  const [revisedEvaluation, setRevisedEvaluation] =
    useState<EvaluationResponse | null>(null);
  const [comparison, setComparison] = useState<ComparisonResponse | null>(null);

  const recoveredConceptIds = useMemo(() => {
    const set = new Set<string>();
    for (const [cid, res] of Object.entries(followUpHistory)) {
      if (res.updated_status === "recovered") {
        set.add(cid);
      }
    }
    return set;
  }, [followUpHistory]);

  /**
   * Clear attempt-specific state from Stage 3 onward.
   */
  const clearAttemptState = () => {
    setInitialText("");
    setInitialAudioBlob(null);
    setInitialEvaluation(null);
    setCurrentEvaluations([]);
    setActiveRecoveryConceptId(null);
    setFollowUpHistory({});
    setRevisedText("");
    setRevisedAudioBlob(null);
    setRevisedEvaluation(null);
    setComparison(null);
  };

  /**
   * Jump to any unlocked/completed stage from `StageStepper`.
   */
  const handleSelectStage = (targetStage: LearningStageId) => {
    logFunctionCall("App.handleSelectStage", {
      from: currentStage,
      to: targetStage,
    });
    if (targetStage === "landing" || completedStages.has(targetStage)) {
      setCurrentStage(targetStage);
    }
  };

  /**
   * Advance from Stage 1 (Landing) to Stage 2 (Topic Selection).
   */
  const handleStartTeachBack = () => {
    logFunctionCall("App.handleStartTeachBack");
    setCompletedStages((prev) => new Set(prev).add("landing"));
    setCurrentStage("topic");
  };

  /**
   * Store the selected `ReferenceModel` and advance to Stage 3 (Explain).
   */
  const handleSelectTopicModel = (model: ReferenceModel) => {
    logFunctionCall("App.handleSelectTopicModel", {
      topicId: model.topic_id,
      source: model.source,
    });

    const isDifferentTopic = selectedModel?.topic_id !== model.topic_id;
    setSelectedModel(model);

    if (isDifferentTopic) {
      clearAttemptState();
      setCompletedStages(new Set<LearningStageId>(["landing", "topic"]));
    } else {
      setCompletedStages((prev) => {
        const next = new Set(prev);
        next.add("landing");
        next.add("topic");
        return next;
      });
    }

    setCurrentStage("explain");
  };

  /**
   * Store immutable `initialEvaluation` from Stage 3, clone working
   * `currentEvaluations`, reset downstream stages, and advance to Stage 4.
   */
  const handleEvaluationComplete = (snapshot: ExplainSubmissionSnapshot) => {
    logFunctionCall("App.handleEvaluationComplete", {
      topicId: snapshot.evaluation.topic_id,
      evaluatedConcepts: snapshot.evaluation.evaluations.length,
    });

    setInitialText(snapshot.textInput);
    setInitialAudioBlob(snapshot.audioBlob);

    // Deep-copy evaluations so initialEvaluation stays strictly immutable
    const clonedEvaluations = snapshot.evaluation.evaluations.map((ev) => ({
      ...ev,
    }));
    setInitialEvaluation({
      ...snapshot.evaluation,
      evaluations: snapshot.evaluation.evaluations.map((ev) => ({ ...ev })),
    });
    setCurrentEvaluations(clonedEvaluations);

    // Reset downstream recovery & comparison state for this fresh attempt
    setActiveRecoveryConceptId(
      snapshot.evaluation.priority_probe_concepts[0] ?? null,
    );
    setFollowUpHistory({});
    setRevisedText("");
    setRevisedAudioBlob(null);
    setRevisedEvaluation(null);
    setComparison(null);

    setCompletedStages(
      new Set<LearningStageId>(["landing", "topic", "explain", "analyze"]),
    );
    setCurrentStage("analyze");
  };

  /**
   * Open Stage 5 (Diagnostic Recovery), optionally focusing a specific concept.
   */
  const handleStartRecovery = (conceptId?: string) => {
    logFunctionCall("App.handleStartRecovery", { conceptId });
    if (conceptId) {
      setActiveRecoveryConceptId(conceptId);
    }
    setCompletedStages((prev) => {
      const next = new Set(prev);
      next.add("analyze");
      next.add("recover");
      return next;
    });
    setCurrentStage("recover");
  };

  /**
   * Record a Stage 5 diagnostic follow-up result and mutate `currentEvaluations`
   * while keeping `initialEvaluation` immutable.
   */
  const handleFollowUpResult = (
    conceptId: string,
    result: FollowUpEvaluationResponse,
  ) => {
    logFunctionCall("App.handleFollowUpResult", {
      conceptId,
      previousStatus: result.previous_status,
      updatedStatus: result.updated_status,
    });

    setFollowUpHistory((prev) => ({
      ...prev,
      [conceptId]: result,
    }));

    setCurrentEvaluations((prev) =>
      prev.map((item) => {
        if (item.concept_id !== conceptId) {
          return item;
        }
        const hasNewEvidence =
          result.follow_up_evidence &&
          result.follow_up_evidence.toLowerCase() !==
            "no direct evidence found";
        return {
          ...item,
          status: result.updated_status,
          evidence_quote: hasNewEvidence
            ? result.follow_up_evidence
            : item.evidence_quote,
          rationale: result.rationale,
        };
      }),
    );
  };

  /**
   * Advance from Stage 4 or Stage 5 to Stage 6 (Re-Explain).
   */
  const handleJumpToReExplain = () => {
    logFunctionCall("App.handleJumpToReExplain");
    setCompletedStages((prev) => {
      const next = new Set(prev);
      next.add("analyze");
      next.add("re-explain");
      return next;
    });
    setCurrentStage("re-explain");
  };

  /**
   * Store Stage 6 `revisedEvaluation` and `comparison`, advancing to Stage 7.
   */
  const handleReExplainComplete = (snapshot: ReExplainCompletionSnapshot) => {
    logFunctionCall("App.handleReExplainComplete", {
      topicId: snapshot.comparison.topic_id,
      recoveredCount: snapshot.comparison.recovered_count,
    });

    setRevisedText(snapshot.revisedText);
    setRevisedAudioBlob(snapshot.revisedAudioBlob);
    setRevisedEvaluation(snapshot.revisedEvaluation);
    setComparison(snapshot.comparison);

    setCompletedStages((prev) => {
      const next = new Set(prev);
      next.add("re-explain");
      next.add("compare");
      return next;
    });
    setCurrentStage("compare");
  };

  /**
   * Reset topic & attempt state cleanly back to Stage 2 (`TopicStage`).
   */
  const handleTryAnotherTopic = () => {
    logFunctionCall("App.handleTryAnotherTopic");
    setSelectedModel(null);
    clearAttemptState();
    setCompletedStages(new Set<LearningStageId>(["landing", "topic"]));
    setCurrentStage("topic");
  };

  /**
   * Keep the current `ReferenceModel`, reset attempt state, and return to Stage 3 (`ExplainStage`).
   */
  const handlePracticeTopicAgain = () => {
    logFunctionCall("App.handlePracticeTopicAgain", {
      topicId: selectedModel?.topic_id,
    });
    clearAttemptState();
    setCompletedStages(
      new Set<LearningStageId>(["landing", "topic", "explain"]),
    );
    setCurrentStage("explain");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] transition-colors duration-200 dark:bg-[#0A0F0B] dark:text-[#F3F6F4]">
      <StageStepper
        currentStage={currentStage}
        completedStages={completedStages}
        selectedTopicName={selectedModel?.topic_name ?? null}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSelectStage={handleSelectStage}
      />

      <main className="mx-auto w-full max-w-7xl px-6 pb-16 lg:px-10">
        {currentStage === "landing" && (
          <LandingStage
            connection={connection}
            onRefreshHealth={refreshHealth}
            onStart={handleStartTeachBack}
          />
        )}

        {currentStage === "topic" && (
          <TopicStage
            selectedModel={selectedModel}
            onSelectTopicModel={handleSelectTopicModel}
          />
        )}

        {currentStage === "explain" && selectedModel && (
          <ExplainStage
            key={`${selectedModel.topic_id}-${initialEvaluation ? "edit" : "fresh"}`}
            referenceModel={selectedModel}
            initialText={initialText}
            initialAudioBlob={initialAudioBlob}
            onBackToTopics={() => setCurrentStage("topic")}
            onEvaluationComplete={handleEvaluationComplete}
          />
        )}

        {currentStage === "analyze" && selectedModel && initialEvaluation && (
          <AnalyzeStage
            referenceModel={selectedModel}
            summaryFeedback={initialEvaluation.summary_feedback}
            studentLanguageDetected={initialEvaluation.student_language_detected}
            transcriptOrInput={initialEvaluation.transcript_or_input}
            currentEvaluations={currentEvaluations}
            priorityProbeConcepts={initialEvaluation.priority_probe_concepts}
            recoveredConceptIds={recoveredConceptIds}
            onReviseInitialInput={() => setCurrentStage("explain")}
            onStartRecovery={handleStartRecovery}
            onJumpToReExplain={handleJumpToReExplain}
          />
        )}

        {currentStage === "recover" && selectedModel && initialEvaluation && (
          <RecoverStage
            referenceModel={selectedModel}
            initialEvaluations={initialEvaluation.evaluations}
            currentEvaluations={currentEvaluations}
            priorityProbeConcepts={initialEvaluation.priority_probe_concepts}
            activeConceptId={activeRecoveryConceptId}
            followUpHistory={followUpHistory}
            onSelectConcept={setActiveRecoveryConceptId}
            onFollowUpResult={handleFollowUpResult}
            onBackToAnalyze={() => setCurrentStage("analyze")}
            onProceedToReExplain={handleJumpToReExplain}
          />
        )}

        {currentStage === "re-explain" &&
          selectedModel &&
          initialEvaluation && (
            <ReExplainStage
              referenceModel={selectedModel}
              initialTranscript={initialEvaluation.transcript_or_input}
              initialEvaluations={initialEvaluation.evaluations}
              currentEvaluations={currentEvaluations}
              initialRevisedText={revisedText}
              initialRevisedAudioBlob={revisedAudioBlob}
              onBackToAnalyze={() => setCurrentStage("analyze")}
              onReExplainComplete={handleReExplainComplete}
            />
          )}

        {currentStage === "compare" &&
          selectedModel &&
          initialEvaluation &&
          revisedEvaluation &&
          comparison && (
            <CompareStage
              referenceModel={selectedModel}
              comparison={comparison}
              initialTranscript={initialEvaluation.transcript_or_input}
              revisedTranscript={revisedEvaluation.transcript_or_input}
              onTryAnotherTopic={handleTryAnotherTopic}
              onPracticeTopicAgain={handlePracticeTopicAgain}
            />
          )}
      </main>
    </div>
  );
}

export default App;
