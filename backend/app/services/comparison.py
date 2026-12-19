"""
Deterministic Comparison Engine (`backend.app.services.comparison`)
===================================================================

Overview
--------
Computes per-concept before-and-after diffs (`ComparisonItem`) and aggregate
progress metrics (`recovered_count`, `misconceptions_corrected_count`,
`still_missing_count`) **100% deterministically in Python** without delegating
arithmetic or status-transition rules to an LLM.

Deterministic Rules
-------------------
- **Mastery Ordering**:
  - Full mastery tier (rank 3): `captured`, `recovered`
  - Partial mastery tier (rank 2): `partial`
  - Missing / unexpressed tier (rank 1): `lost`
  - Misconception tier (rank 0): `misunderstood`
- **`improved`**: `True` iff the concept moved strictly upward into a higher
  mastery tier AND `final_status` is at least `partial` (`partial`, `captured`,
  or `recovered`). Transitioning from `misunderstood` to `lost` (merely omitting
  a previously misunderstood point) is NOT counted as `improved`.
- **`recovered_count`**: Count of concepts where `initial_status` was NOT in
  `{captured, recovered}` and `final_status` IS in `{captured, recovered}`.
- **`misconceptions_corrected_count`**: Count of concepts where
  `initial_status == misunderstood` and `final_status` is in
  `{partial, captured, recovered}`.
- **`still_missing_count`**: Count of concepts where `final_status` remains in
  `{lost, misunderstood}`.

Use Cases
---------
1. **Reliable Scoring (`compare_explanations`)**: Supplies exact counts and
   per-concept transition notes before Gemini generates `overall_feedback`.
2. **Offline Unit Verification (`test_pipeline.py`)**: Verified directly in
   automated offline tests with zero network or API dependencies.
"""

from __future__ import annotations

from dataclasses import dataclass

from ..logging_utils import log_call
from ..schemas.assessment import (
    ComparisonItem,
    ConceptEvaluation,
    ConceptStatus,
    ReferenceModel,
)

MASTERED_STATUSES: frozenset[ConceptStatus] = frozenset(
    {ConceptStatus.CAPTURED, ConceptStatus.RECOVERED}
)

DEMONSTRATED_PROGRESS_STATUSES: frozenset[ConceptStatus] = frozenset(
    {ConceptStatus.PARTIAL, ConceptStatus.CAPTURED, ConceptStatus.RECOVERED}
)

STILL_MISSING_STATUSES: frozenset[ConceptStatus] = frozenset(
    {ConceptStatus.LOST, ConceptStatus.MISUNDERSTOOD}
)

STATUS_TIER_RANK: dict[ConceptStatus, int] = {
    ConceptStatus.MISUNDERSTOOD: 0,
    ConceptStatus.LOST: 1,
    ConceptStatus.PARTIAL: 2,
    ConceptStatus.RECOVERED: 3,
    ConceptStatus.CAPTURED: 3,
}


@dataclass(frozen=True)
class DeterministicComparisonSummary:
    """Container holding deterministic diff items and aggregate counts."""

    comparisons: list[ComparisonItem]
    recovered_count: int
    misconceptions_corrected_count: int
    still_missing_count: int


@log_call
def is_status_improved(initial: ConceptStatus, final: ConceptStatus) -> bool:
    """Return True if `final` represents genuine conceptual progress over `initial`."""
    if final not in DEMONSTRATED_PROGRESS_STATUSES:
        return False
    return STATUS_TIER_RANK[final] > STATUS_TIER_RANK[initial]


@log_call
def build_transition_note(
    concept_name: str,
    initial: ConceptStatus,
    final: ConceptStatus,
    improved: bool,
) -> str:
    """Build a concise, deterministic human-readable note describing a concept's transition."""
    if initial == ConceptStatus.MISUNDERSTOOD and final in MASTERED_STATUSES:
        return f"Corrected earlier misconception on {concept_name} and demonstrated clear understanding ({initial.value} -> {final.value})."
    if initial == ConceptStatus.MISUNDERSTOOD and final == ConceptStatus.PARTIAL:
        return f"Partially corrected misconception on {concept_name}, with minor nuance remaining ({initial.value} -> {final.value})."
    if initial not in MASTERED_STATUSES and final in MASTERED_STATUSES:
        return f"Successfully recovered {concept_name} ({initial.value} -> {final.value})."
    if improved:
        return f"Progressed on {concept_name} ({initial.value} -> {final.value})."
    if initial in MASTERED_STATUSES and final in MASTERED_STATUSES:
        return f"Maintained solid understanding of {concept_name} ({initial.value} -> {final.value})."
    if initial in DEMONSTRATED_PROGRESS_STATUSES and final in STILL_MISSING_STATUSES:
        return f"{concept_name} was omitted or unclear in the revised pass ({initial.value} -> {final.value})."
    if final == ConceptStatus.MISUNDERSTOOD:
        return f"{concept_name} still reflects a misconception that needs clarification ({initial.value} -> {final.value})."
    return f"{concept_name} remains {final.value} ({initial.value} -> {final.value})."


@log_call
def compute_deterministic_comparison(
    reference: ReferenceModel,
    initial_evals: list[ConceptEvaluation],
    revised_evals: list[ConceptEvaluation],
) -> DeterministicComparisonSummary:
    """Deterministically compare initial and revised concept evaluations against a ReferenceModel."""
    initial_by_id = {ev.concept_id: ev for ev in initial_evals}
    revised_by_id = {ev.concept_id: ev for ev in revised_evals}

    ordered_concepts: list[tuple[str, str]] = [
        (concept.id, concept.name) for concept in reference.concepts
    ]
    known_ids = {cid for cid, _ in ordered_concepts}

    for ev in list(initial_evals) + list(revised_evals):
        if ev.concept_id not in known_ids:
            ordered_concepts.append((ev.concept_id, ev.concept_name))
            known_ids.add(ev.concept_id)

    comparisons: list[ComparisonItem] = []
    recovered_count = 0
    misconceptions_corrected_count = 0
    still_missing_count = 0

    for concept_id, concept_name in ordered_concepts:
        init_ev = initial_by_id.get(concept_id)
        rev_ev = revised_by_id.get(concept_id)

        initial_status = init_ev.status if init_ev is not None else ConceptStatus.LOST
        final_status = rev_ev.status if rev_ev is not None else ConceptStatus.LOST
        display_name = (
            concept_name
            or (rev_ev.concept_name if rev_ev else None)
            or (init_ev.concept_name if init_ev else concept_id)
        )

        improved = is_status_improved(initial_status, final_status)
        note = build_transition_note(display_name, initial_status, final_status, improved)

        if initial_status not in MASTERED_STATUSES and final_status in MASTERED_STATUSES:
            recovered_count += 1

        if (
            initial_status == ConceptStatus.MISUNDERSTOOD
            and final_status in DEMONSTRATED_PROGRESS_STATUSES
        ):
            misconceptions_corrected_count += 1

        if final_status in STILL_MISSING_STATUSES:
            still_missing_count += 1

        comparisons.append(
            ComparisonItem(
                concept_id=concept_id,
                concept_name=display_name,
                initial_status=initial_status,
                final_status=final_status,
                improved=improved,
                note=note,
            )
        )

    return DeterministicComparisonSummary(
        comparisons=comparisons,
        recovered_count=recovered_count,
        misconceptions_corrected_count=misconceptions_corrected_count,
        still_missing_count=still_missing_count,
    )
