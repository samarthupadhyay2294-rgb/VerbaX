from pydantic import BaseModel


class Language(BaseModel):
    code: str
    name: str
    targets: list[str]


class LanguagesResponse(BaseModel):
    languages: list[Language]
