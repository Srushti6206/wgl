"""
Seed Reference Models (`backend.app.data.seed_topics`)
======================================================

Overview
--------
Defines rich, domain-accurate `ReferenceModel` rubrics for the three built-in
computer science topics in **What Got Lost?**:

1. **`db-normalization` (Database Normalization)** — Primary hero demo topic!
   Covers `table_decomposition`, `redundancy_reduction`, `data_organization`,
   `update_anomaly`, `insertion_anomaly`, `deletion_anomaly`,
   `functional_dependencies`, and `normal_forms`. Includes the exact diagnostic
   scenario on `update_anomaly` asking what happens when a student's or
   customer's address is updated in only one row out of five.
2. **`acid-properties` (ACID Properties)** — Covers `atomicity`, `consistency`,
   `isolation`, and `durability` with transaction-failure and concurrency probes.
3. **`os-deadlocks` (OS Deadlocks)** — Covers the four Coffman conditions
   (`mutual_exclusion`, `hold_and_wait`, `no_preemption`, `circular_wait`) plus
   `deadlock_prevention_avoidance`.

Use Cases
---------
1. **Topic Discovery (`list_seed_topics`)**: Powers `GET /api/topics` with
   lightweight metadata (`topic_id`, `topic_name`, `level`, `concept_count`).
2. **Rubric Retrieval (`get_seed_topic`)**: Powers `GET /api/topics/{topic_id}`
   and supplies ground-truth `ReferenceModel`s to `/api/evaluate`,
   `/api/diagnose-followup`, and `/api/compare`.
3. **Multilingual & Hinglish Demo Grounding**: Lists everyday phrasing and
   code-switched cues alongside formal terminology in `expected_terms` so
   students explaining concepts in Hinglish, Hindi, Marathi, or informal
   English are evaluated on conceptual meaning rather than rote jargon.
"""

from __future__ import annotations

from typing import Optional

from ..logging_utils import log_call
from ..schemas.assessment import ReferenceConcept, ReferenceModel, TopicSummary

DB_NORMALIZATION_MODEL = ReferenceModel(
    topic_id="db-normalization",
    topic_name="Database Normalization",
    level="undergraduate",
    source="seed",
    concepts=[
        ReferenceConcept(
            id="table_decomposition",
            name="Table Decomposition",
            importance="core",
            description=(
                "Breaking a large, wide unnormalized table into smaller, well-focused "
                "related tables linked via primary and foreign keys without losing information."
            ),
            expected_terms=[
                "split tables",
                "divide tables",
                "tables ko divide",
                "smaller tables",
                "decompose",
                "foreign key",
                "lossless join",
            ],
            common_misconceptions=[
                "Thinking splitting tables arbitrarily is always lossless even without proper key links.",
                "Assuming normalization deletes business data rather than restructuring it across linked tables.",
            ],
            diagnostic_question=(
                "When we split one big table into two smaller tables, how do we make sure "
                "we can still reconstruct which records belong together without creating fake rows?"
            ),
        ),
        ReferenceConcept(
            id="redundancy_reduction",
            name="Redundancy Reduction",
            importance="core",
            description=(
                "Eliminating unnecessary repetition of the same fact (such as repeating a "
                "department name or customer address on every transaction row)."
            ),
            expected_terms=[
                "repeated data kam",
                "duplicate data",
                "redundancy",
                "repetition",
                "avoid repeating",
                "duplication",
            ],
            common_misconceptions=[
                "Believing normalization removes primary/foreign key values that are legitimately needed to link tables.",
                "Thinking the sole goal of reducing redundancy is saving disk space rather than protecting data consistency.",
            ],
            diagnostic_question=(
                "Why is repeating the same customer email or department details across dozens of rows "
                "riskier than just wasting a few kilobytes of storage?"
            ),
        ),
        ReferenceConcept(
            id="data_organization",
            name="Structured Data Organization",
            importance="supporting",
            description=(
                "Structuring each relational table so it represents a single cohesive entity or "
                "relationship, making the schema clean, maintainable, and easier to manage."
            ),
            expected_terms=[
                "properly manage",
                "clean structure",
                "organize data",
                "separate entities",
                "maintainable schema",
            ],
            common_misconceptions=[
                "Equating 'neat-looking tables' with formal normalization without checking dependencies or anomalies.",
            ],
            diagnostic_question=(
                "How do you decide whether two attributes belong in the same table or in separate tables?"
            ),
        ),
        ReferenceConcept(
            id="update_anomaly",
            name="Update Anomaly",
            importance="core",
            description=(
                "Data inconsistency caused when a repeated attribute (like a student's or customer's "
                "address) is updated in some rows of an unnormalized table but missed in others, "
                "leaving conflicting versions of the truth."
            ),
            expected_terms=[
                "update anomaly",
                "partial update",
                "inconsistent data",
                "old address and new address",
                "conflicting rows",
                "update in multiple places",
            ],
            common_misconceptions=[
                "Confusing an update anomaly with a slow UPDATE query rather than contradictory data states.",
            ],
            diagnostic_question=(
                "Suppose a student's or customer's address is stored across five rows in a single "
                "unnormalized table, and we update their address in only one row out of the five—"
                "what happens to the database?"
            ),
        ),
        ReferenceConcept(
            id="insertion_anomaly",
            name="Insertion Anomaly",
            importance="core",
            description=(
                "Inability to record facts about one entity (such as a newly created university course "
                "or department) because another coupled entity (such as an enrolled student) does not exist yet."
            ),
            expected_terms=[
                "insertion anomaly",
                "cannot insert",
                "missing primary key part",
                "null key",
                "new course without students",
            ],
            common_misconceptions=[
                "Confusing insertion anomaly with ordinary syntax or data-type validation errors on INSERT.",
            ],
            diagnostic_question=(
                "If student info and course info live together in one table keyed by (student_id, course_id), "
                "what happens when the university wants to add a brand-new course before any student enrolls?"
            ),
        ),
        ReferenceConcept(
            id="deletion_anomaly",
            name="Deletion Anomaly",
            importance="core",
            description=(
                "Unintended loss of important facts about one entity when deleting the last row "
                "representing a related event (e.g., losing a course's or supplier's details when "
                "deleting the sole enrollment or order row)."
            ),
            expected_terms=[
                "deletion anomaly",
                "accidental data loss",
                "delete last row",
                "lose department or course info",
            ],
            common_misconceptions=[
                "Confusing deletion anomaly with accidental `DELETE` without a `WHERE` clause or `ON DELETE CASCADE`.",
            ],
            diagnostic_question=(
                "In a single combined enrollment table, if only one student is taking 'Compilers' and "
                "that student drops out so we delete their row, what unintended side effect happens?"
            ),
        ),
        ReferenceConcept(
            id="functional_dependencies",
            name="Functional Dependencies",
            importance="core",
            description=(
                "Formal constraint X -> Y meaning the value of attribute(s) X uniquely determines "
                "the value of attribute(s) Y, forming the mathematical basis for deciding how to decompose tables."
            ),
            expected_terms=[
                "functional dependency",
                "determines",
                "X -> Y",
                "determinant",
                "partial dependency",
                "transitive dependency",
                "candidate key",
            ],
            common_misconceptions=[
                "Assuming X -> Y also implies Y -> X (confusing one-way determination with a 1-to-1 bijection).",
                "Inferring a functional dependency from a tiny 3-row sample rather than domain rules.",
            ],
            diagnostic_question=(
                "If knowing `student_id` always tells you the exact `department_name`, and knowing "
                "`department_name` always tells you `hod_name`, how does that chain guide how we split the table?"
            ),
        ),
        ReferenceConcept(
            id="normal_forms",
            name="Normal Forms (1NF, 2NF, 3NF, BCNF)",
            importance="core",
            description=(
                "Progressive structural rules: 1NF ensures atomic values, 2NF removes partial "
                "dependencies on composite keys, 3NF removes transitive dependencies on non-prime "
                "attributes, and BCNF requires every determinant to be a superkey."
            ),
            expected_terms=[
                "1NF",
                "2NF",
                "3NF",
                "BCNF",
                "atomic values",
                "partial dependency",
                "transitive dependency",
                "superkey",
            ],
            common_misconceptions=[
                "Thinking a table with a single-column primary key can still violate 2NF despite already being in 1NF.",
                "Assuming every production table must always be normalized to BCNF/5NF regardless of read join trade-offs.",
            ],
            diagnostic_question=(
                "What specific kind of bad dependency does moving from 2NF to 3NF eliminate?"
            ),
        ),
    ],
    relationships=[
        "Uncontrolled redundancy in a single wide table directly causes update, insertion, and deletion anomalies.",
        "Functional dependencies (X -> Y) reveal partial and transitive dependencies inside a table.",
        "Normal forms (1NF -> 2NF -> 3NF -> BCNF) use functional dependencies to guide lossless table decomposition.",
        "Proper table decomposition eliminates redundancy and prevents modification anomalies while preserving data integrity.",
    ],
)


ACID_PROPERTIES_MODEL = ReferenceModel(
    topic_id="acid-properties",
    topic_name="ACID Properties in Database Transactions",
    level="undergraduate",
    source="seed",
    concepts=[
        ReferenceConcept(
            id="atomicity",
            name="Atomicity (All-or-Nothing Execution)",
            importance="core",
            description=(
                "Treats a multi-step database transaction as a single indivisible unit: either "
                "every operation succeeds and commits, or any failure rolls back all partial changes."
            ),
            expected_terms=[
                "atomicity",
                "all or nothing",
                "rollback",
                "abort",
                "commit",
                "undo log",
                "indivisible",
            ],
            common_misconceptions=[
                "Confusing database atomicity with CPU atomic instructions or concurrency locking (which is Isolation).",
            ],
            diagnostic_question=(
                "Suppose Rs. 500 is debited from Account A, and the server loses power right before "
                "crediting Account B—what must Atomicity guarantee when the database recovers?"
            ),
        ),
        ReferenceConcept(
            id="consistency",
            name="Consistency (Invariant & Constraint Preservation)",
            importance="core",
            description=(
                "Ensures every committed transaction transitions the database from one valid state "
                "to another, preserving all schema constraints, foreign keys, triggers, and application invariants."
            ),
            expected_terms=[
                "consistency",
                "valid state",
                "constraints",
                "invariants",
                "rules preserved",
                "foreign key",
                "balance non-negative",
            ],
            common_misconceptions=[
                "Confusing ACID Consistency (single-node invariant preservation) with CAP theorem consistency (linearizable replica reads).",
            ],
            diagnostic_question=(
                "If a bank rule states an account balance can never drop below zero, what happens to a "
                "transaction that tries to withdraw Rs. 1,000 from an account holding Rs. 400?"
            ),
        ),
        ReferenceConcept(
            id="isolation",
            name="Isolation (Concurrent Transaction Independence)",
            importance="core",
            description=(
                "Controls visibility of intermediate uncommitted changes among concurrently running "
                "transactions so concurrent execution behaves safely without dirty reads, lost updates, or race anomalies."
            ),
            expected_terms=[
                "isolation",
                "concurrent transactions",
                "parallel",
                "dirty read",
                "lost update",
                "serializable",
                "locks",
                "MVCC",
            ],
            common_misconceptions=[
                "Assuming Isolation always means transactions run strictly one-by-one on a single thread rather than concurrently with concurrency control.",
            ],
            diagnostic_question=(
                "Two users try to book the very last train seat at the exact same millisecond—what "
                "goes wrong if their transactions lack proper Isolation?"
            ),
        ),
        ReferenceConcept(
            id="durability",
            name="Durability ( Crash-Resilient Persistence )",
            importance="core",
            description=(
                "Guarantees that once a transaction is acknowledged as committed, its changes survive "
                "power loss, OS crashes, or restarts via non-volatile storage and write-ahead logging (WAL)."
            ),
            expected_terms=[
                "durability",
                "permanent",
                "survives crash",
                "power failure",
                "disk",
                "non-volatile",
                "WAL",
                "redo log",
            ],
            common_misconceptions=[
                "Thinking data held only in RAM buffers is already durable before the write-ahead log is flushed to disk.",
            ],
            diagnostic_question=(
                "Right after the database returns 'Payment Successful (Committed)' to the user, the "
                "machine's power cord is pulled—how does the database still remember that commit on reboot?"
            ),
        ),
    ],
    relationships=[
        "Atomicity (via undo logging) and Isolation (via locking/MVCC) together protect Consistency invariants under failures and concurrency.",
        "Durability (via write-ahead redo logs flushed on commit) ensures committed state transitions permanently survive crashes.",
    ],
)


OS_DEADLOCKS_MODEL = ReferenceModel(
    topic_id="os-deadlocks",
    topic_name="Operating System Deadlocks",
    level="undergraduate",
    source="seed",
    concepts=[
        ReferenceConcept(
            id="mutual_exclusion",
            name="Mutual Exclusion",
            importance="core",
            description=(
                "At least one resource must be held in a non-shareable mode so only one process/thread "
                "can use it at a time, forcing other requesters to wait."
            ),
            expected_terms=[
                "mutual exclusion",
                "mutex",
                "non-shareable",
                "one process at a time",
                "exclusive lock",
            ],
            common_misconceptions=[
                "Thinking read-only shareable files can cause a deadlock on their own without exclusive locks.",
            ],
            diagnostic_question=(
                "Could a deadlock ever happen if every resource involved allowed unlimited simultaneous shared access? Why or why not?"
            ),
        ),
        ReferenceConcept(
            id="hold_and_wait",
            name="Hold and Wait",
            importance="core",
            description=(
                "A process currently holding at least one allocated resource simultaneously blocks "
                "waiting to acquire additional resources held by other processes."
            ),
            expected_terms=[
                "hold and wait",
                "holding one resource",
                "waiting for another",
                "partial allocation",
            ],
            common_misconceptions=[
                "Confusing normal waiting for a single lock (when holding nothing) with Hold and Wait.",
            ],
            diagnostic_question=(
                "If we require a thread to release its current lock whenever it fails to acquire a second lock, "
                "which deadlock condition are we breaking?"
            ),
        ),
        ReferenceConcept(
            id="no_preemption",
            name="No Preemption",
            importance="core",
            description=(
                "Allocated resources cannot be forcibly taken away from a process by the OS; they can "
                "only be released voluntarily by the process holding them after completing its task."
            ),
            expected_terms=[
                "no preemption",
                "cannot force release",
                "voluntary release",
                "cannot steal lock",
            ],
            common_misconceptions=[
                "Confusing CPU time-slice preemption by the scheduler with preempting a held mutex or printer lock.",
            ],
            diagnostic_question=(
                "Even on a preemptive multitasking OS that switches CPU cores every few milliseconds, "
                "why can two threads holding mutexes still deadlock?"
            ),
        ),
        ReferenceConcept(
            id="circular_wait",
            name="Circular Wait",
            importance="core",
            description=(
                "A closed cycle of processes {P0, P1, ..., Pn} exists where P0 waits for a resource "
                "held by P1, P1 waits for P2, ..., and Pn waits for a resource held by P0."
            ),
            expected_terms=[
                "circular wait",
                "cycle",
                "resource allocation graph",
                "P1 waits for P2 and P2 waits for P1",
                "lock ordering",
            ],
            common_misconceptions=[
                "Assuming any cycle in a resource-allocation graph with multi-instance resources always guarantees a deadlock.",
            ],
            diagnostic_question=(
                "How does enforcing a strict global numbering order on locks (always acquire Lock #1 before Lock #2) "
                "prevent a cycle from forming?"
            ),
        ),
        ReferenceConcept(
            id="deadlock_prevention_avoidance",
            name="Deadlock Prevention & Avoidance",
            importance="core",
            description=(
                "Strategies to stop deadlocks before they occur: Prevention structurally invalidates "
                "at least one of the four Coffman conditions (e.g., lock ordering), while Avoidance "
                "(e.g., Banker's Algorithm) dynamically checks safe states before granting requests."
            ),
            expected_terms=[
                "deadlock prevention",
                "deadlock avoidance",
                "break one condition",
                "lock ordering",
                "Banker's algorithm",
                "safe state",
            ],
            common_misconceptions=[
                "Thinking you must break all four Coffman conditions to prevent deadlock, when breaking even one condition suffices.",
                "Confusing deadlock prevention/avoidance with deadlock detection and recovery (killing a deadlocked process after the fact).",
            ],
            diagnostic_question=(
                "Since all four Coffman conditions must hold simultaneously for a deadlock to occur, "
                "how many of the four conditions do we need to break to guarantee deadlock prevention?"
            ),
        ),
    ],
    relationships=[
        "Deadlock occurs if and only if Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait all hold simultaneously.",
        "Deadlock Prevention structurally negates at least one of the four Coffman conditions (most commonly Circular Wait via lock ordering).",
        "Deadlock Avoidance (such as Banker's Algorithm) uses advance resource-claim knowledge to keep allocations in a safe state.",
    ],
)


SEED_TOPICS_BY_ID: dict[str, ReferenceModel] = {
    DB_NORMALIZATION_MODEL.topic_id: DB_NORMALIZATION_MODEL,
    ACID_PROPERTIES_MODEL.topic_id: ACID_PROPERTIES_MODEL,
    OS_DEADLOCKS_MODEL.topic_id: OS_DEADLOCKS_MODEL,
}


@log_call
def list_seed_topics() -> list[TopicSummary]:
    """Return summary metadata (id, name, level, concept count) for all curated seed topics."""
    return [
        TopicSummary(
            topic_id=model.topic_id,
            topic_name=model.topic_name,
            level=model.level,
            concept_count=len(model.concepts),
        )
        for model in SEED_TOPICS_BY_ID.values()
    ]


@log_call
def get_seed_topic(topic_id: str) -> Optional[ReferenceModel]:
    """Look up and return a deep copy of a seed ReferenceModel by `topic_id`, or None if unknown."""
    normalized_id = topic_id.strip().lower()
    seed = SEED_TOPICS_BY_ID.get(normalized_id)
    if seed is None:
        return None
    return seed.model_copy(deep=True)
