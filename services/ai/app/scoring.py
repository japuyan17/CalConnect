from .schemas import Candidate, Questionnaire, Ranked, Student

WEIGHTS = {
    "availability": 0.30,
    "style": 0.20,
    "preferences": 0.25,
    "mode": 0.10,
    "quality": 0.15,
}

PRIOR_RATING = 4.0
PRIOR_WEIGHT = 5
SLOTS_FOR_FULL_SCORE = 3
SCALE_KEYS = ("structure", "pace", "energy", "feedback")


def availability_score(a: list[str], b: list[str]) -> float:
    if not a or not b:
        return 0.0
    shared = len(set(a) & set(b))
    return min(1.0, shared / SLOTS_FOR_FULL_SCORE)


def style_score(a: Questionnaire, b: Questionnaire) -> float:
    return 1.0 if a.learningStyle == b.learningStyle else 0.4


def preference_score(a: Questionnaire, b: Questionnaire) -> float:
    diffs = [abs(getattr(a, k) - getattr(b, k)) / 4 for k in SCALE_KEYS]
    return 1.0 - sum(diffs) / len(diffs)


def mode_score(a: Questionnaire, b: Questionnaire) -> float:
    if "either" in (a.sessionMode, b.sessionMode) or a.sessionMode == b.sessionMode:
        return 1.0
    return 0.0


def quality_score(avg: float, count: int) -> float:
    bayes = (avg * count + PRIOR_RATING * PRIOR_WEIGHT) / (count + PRIOR_WEIGHT)
    return bayes / 5


def score_candidate(student: Student, c: Candidate) -> Ranked:
    parts = {"availability": availability_score(student.availability, c.availability)}
    if student.questionnaire and c.questionnaire:
        parts["style"] = style_score(student.questionnaire, c.questionnaire)
        parts["preferences"] = preference_score(student.questionnaire, c.questionnaire)
        parts["mode"] = mode_score(student.questionnaire, c.questionnaire)
    else:
        parts.update(style=0.0, preferences=0.0, mode=0.0)
    parts["quality"] = quality_score(c.ratingAvg, c.ratingCount)

    total = sum(WEIGHTS[k] * v for k, v in parts.items())
    return Ranked(
        id=c.id,
        score=round(total, 4),
        breakdown={k: round(v, 3) for k, v in parts.items()},
    )


def rank(student: Student, candidates: list[Candidate], limit: int) -> list[Ranked]:
    scored = [score_candidate(student, c) for c in candidates]
    return sorted(scored, key=lambda r: (-r.score, r.id))[:limit]
