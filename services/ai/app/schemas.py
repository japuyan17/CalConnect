from pydantic import BaseModel, Field


class Questionnaire(BaseModel):
    learningStyle: str
    sessionMode: str
    structure: int = Field(ge=1, le=5)
    pace: int = Field(ge=1, le=5)
    energy: int = Field(ge=1, le=5)
    feedback: int = Field(ge=1, le=5)


class Student(BaseModel):
    questionnaire: Questionnaire | None = None
    availability: list[str] = Field(default_factory=list, max_length=112)


class Candidate(Student):
    id: str
    ratingAvg: float = Field(default=0, ge=0, le=5)
    ratingCount: int = Field(default=0, ge=0)
    sessionsCompleted: int = Field(default=0, ge=0)


class RankRequest(BaseModel):
    student: Student
    candidates: list[Candidate] = Field(max_length=500)
    limit: int = Field(default=10, ge=1, le=50)


class Ranked(BaseModel):
    id: str
    score: float
    breakdown: dict[str, float]


class RankResponse(BaseModel):
    results: list[Ranked]
