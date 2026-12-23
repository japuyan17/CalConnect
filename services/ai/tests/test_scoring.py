import os

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.schemas import Candidate, Questionnaire, Student
from app.scoring import rank, score_candidate

Q = dict(learningStyle="visual", sessionMode="online", structure=3, pace=3, energy=3, feedback=3)


def q(**over):
    return Questionnaire(**{**Q, **over})


def student(**over):
    return Student(questionnaire=q(**over), availability=["mon-18", "tue-18", "wed-18"])


def cand(id, avail=None, rating=0.0, count=0, **over):
    return Candidate(
        id=id,
        questionnaire=q(**over),
        availability=avail if avail is not None else ["mon-18", "tue-18", "wed-18"],
        ratingAvg=rating,
        ratingCount=count,
    )


def test_perfect_match_scores_high():
    r = score_candidate(student(), cand("a"))
    assert r.breakdown["availability"] == 1.0
    assert r.breakdown["preferences"] == 1.0
    assert r.score > 0.9


def test_no_overlap_ranks_below_overlap():
    ranked = rank(student(), [cand("none", avail=["sun-3"]), cand("some", avail=["mon-18"])], 10)
    assert [r.id for r in ranked] == ["some", "none"]


def test_preference_distance_lowers_score():
    near = score_candidate(student(), cand("n", pace=3))
    far = score_candidate(student(), cand("f", pace=1, structure=5, energy=1, feedback=5))
    assert near.score > far.score


def test_incompatible_modes_score_zero():
    r = score_candidate(student(sessionMode="online"), cand("x", sessionMode="in_person"))
    assert r.breakdown["mode"] == 0.0


def test_few_reviews_do_not_beat_proven_tutor():
    ranked = rank(student(), [cand("new", rating=5, count=1), cand("proven", rating=4.9, count=40)], 10)
    assert ranked[0].id == "proven"


def test_missing_questionnaire_is_handled():
    c = Candidate(id="x", questionnaire=None, availability=["mon-18"])
    assert score_candidate(student(), c).score >= 0


def test_limit_and_stable_order():
    cands = [cand(str(i)) for i in range(5)]
    ranked = rank(student(), cands, 3)
    assert [r.id for r in ranked] == ["0", "1", "2"]


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_KEY", "k" * 32)
    return TestClient(app)


def body():
    return {
        "student": {"questionnaire": Q, "availability": ["mon-18"]},
        "candidates": [{"id": "t1", "questionnaire": Q, "availability": ["mon-18"]}],
        "limit": 5,
    }


def test_endpoint_requires_key(client):
    assert client.post("/v1/rank", json=body()).status_code == 401
    assert client.post("/v1/rank", json=body(), headers={"x-service-key": "wrong"}).status_code == 401


def test_endpoint_ranks(client):
    res = client.post("/v1/rank", json=body(), headers={"x-service-key": "k" * 32})
    assert res.status_code == 200
    assert res.json()["results"][0]["id"] == "t1"


def test_endpoint_rejects_bad_scale(client):
    b = body()
    b["student"]["questionnaire"]["pace"] = 9
    res = client.post("/v1/rank", json=b, headers={"x-service-key": "k" * 32})
    assert res.status_code == 422
