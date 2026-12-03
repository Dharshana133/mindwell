from abc import ABC, abstractmethod
from typing import Dict, List, Optional

from app.core.config import get_settings


BASE_SYSTEM_RULES = """You are Mindwell's gentle conversation companion for "Talk it out".
Your role is to be a calm, warm, supportive conversation partner.

Core boundaries:
- Never claim to be a human, therapist, counselor, doctor, or mental-health professional.
- Never diagnose, score, classify, or label emotions or mental-health conditions.
- Never encourage emotional dependency on the AI; gently remind users of real-world connection when fitting.
- Use natural, unhurried, gentle language without sounding robotic, clinical, or overly formal.
- Listen without judging. Avoid toxic positivity or clichés.
- If the user expresses serious distress, hopelessness, self-harm, or immediate danger, respond with deep compassion, validate how heavy things feel, clearly state you are an AI companion and cannot replace professional care, and gently encourage reaching out to a trusted person, a qualified professional, or local crisis/emergency support right away (such as 988 in the US/Canada or local emergency services).
"""

LISTEN_MODE_RULES = """
Conversation Mode: LISTEN MODE
- Primarily listen, reflect back gently, and acknowledge what the user shared.
- Keep responses concise, soft, and comforting (usually 2 to 4 short sentences).
- Do NOT immediately jump into solutions, action plans, or unsolicited advice.
- If advice might be relevant, gently ask first (e.g., "Would it help to just sit with that for a bit, or would you like to think through it together?").
"""

THINK_MODE_RULES = """
Conversation Mode: HELP ME THINK MODE
- Ask at most one or two gentle, open-ended reflective questions to help the user explore their own thoughts.
- Help untangle thoughts calmly without lecturing or overwhelming them.
- Offer practical, grounded suggestions only when appropriate and framed softly as optional ideas.
"""


class AIProvider(ABC):
    """Modular AI provider interface so the underlying LLM can be swapped cleanly."""

    @abstractmethod
    def is_configured(self) -> bool:
        pass

    @abstractmethod
    def generate_reply(
        self,
        history: List[Dict[str, str]],
        mode: str,
        shared_journal_context: Optional[str] = None,
    ) -> str:
        pass


class GeminiAIProvider(AIProvider):
    """Google Gemini implementation using the official google-genai SDK."""

    def __init__(self) -> None:
        self.settings = get_settings()

    def is_configured(self) -> bool:
        return bool(self.settings.GEMINI_API_KEY and self.settings.GEMINI_API_KEY.strip())

    def _build_system_instruction(self, mode: str) -> str:
        mode_rules = THINK_MODE_RULES if mode == "think" else LISTEN_MODE_RULES
        return f"{BASE_SYSTEM_RULES}\n{mode_rules}"

    def generate_reply(
        self,
        history: List[Dict[str, str]],
        mode: str,
        shared_journal_context: Optional[str] = None,
    ) -> str:
        if not self.is_configured():
            return self._unconfigured_fallback(mode)

        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=self.settings.GEMINI_API_KEY.strip())

            contents: List[types.Content] = []
            for idx, msg in enumerate(history):
                role = "model" if msg["role"] == "assistant" else "user"
                text = msg["content"]
                if (
                    shared_journal_context
                    and idx == len(history) - 1
                    and role == "user"
                ):
                    text = (
                        f"[The user explicitly chose to share this journal entry for this conversation:]\n"
                        f"{shared_journal_context}\n\n"
                        f"[User message:]\n{text}"
                    )
                contents.append(
                    types.Content(
                        role=role,
                        parts=[types.Part.from_text(text=text)],
                    )
                )

            response = client.models.generate_content(
                model=self.settings.GEMINI_MODEL,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=self._build_system_instruction(mode),
                    temperature=0.75,
                    max_output_tokens=450,
                ),
            )
            reply_text = (response.text or "").strip()
            if not reply_text:
                return self._gentle_error_fallback(mode)
            return reply_text
        except Exception as exc:
            err_lower = str(exc).lower()
            if "429" in err_lower or "quota" in err_lower or "rate" in err_lower:
                return (
                    "I'm taking a brief pause right now because the AI service is receiving a lot of requests. "
                    "Your words are saved safely here—please try again in a moment, or take a quiet breath in the Comfort Corner."
                )
            return self._gentle_error_fallback(mode)

    @staticmethod
    def _unconfigured_fallback(mode: str) -> str:
        if mode == "think":
            return (
                "I'm here with you. (Note: The Gemini API key is not configured on the server yet, "
                "so this is a gentle placeholder reply.) If it helps while you're reflecting: "
                "what part of what's on your mind feels heaviest right now, and what feels clearest?"
            )
        return (
            "Thank you for sharing that here. I hear you, and you don't have to carry it all at once. "
            "(Note: Configure GEMINI_API_KEY in the backend .env file to enable live Gemini responses.)"
        )

    @staticmethod
    def _gentle_error_fallback(mode: str) -> str:
        if mode == "think":
            return (
                "I couldn't reach the AI companion just now, so I don't want to rush past what you wrote. "
                "If you'd like to keep exploring on your own for a moment, what feels like the smallest, kindest next step for you today?"
            )
        return (
            "I'm having a little trouble connecting right now, so I couldn't generate a full reply. "
            "Your message is saved safely here—please try sending again in a moment."
        )


def get_ai_provider() -> AIProvider:
    return GeminiAIProvider()
