from abc import ABC, abstractmethod
import hashlib
import re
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
    """Google Gemini implementation using the official google-genai SDK with caring contextual fallback."""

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
            return self._caring_contextual_reply(history, mode, shared_journal_context)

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
                return self._caring_contextual_reply(history, mode, shared_journal_context)
            return reply_text
        except Exception as exc:
            err_lower = str(exc).lower()
            if "429" in err_lower or "quota" in err_lower or "rate" in err_lower:
                return (
                    "I'm taking a brief pause right now because too many requests came in at once. "
                    "Your words are safe right here—take a slow breath and send again in a moment."
                )
            return self._caring_contextual_reply(history, mode, shared_journal_context)

    @staticmethod
    def _pick_non_repeating(candidates: List[str], history: List[Dict[str, str]], seed_text: str) -> str:
        recent_assistant = {
            m["content"] for m in history if m.get("role") == "assistant"
        }
        fresh = [c for c in candidates if c not in recent_assistant]
        pool = fresh or candidates
        digest = hashlib.sha256(f"{seed_text}:{len(history)}".encode("utf-8")).hexdigest()
        index = int(digest[:8], 16) % len(pool)
        return pool[index]

    @classmethod
    def _caring_contextual_reply(
        cls,
        history: List[Dict[str, str]],
        mode: str,
        shared_journal_context: Optional[str] = None,
    ) -> str:
        latest = ""
        for msg in reversed(history):
            if msg.get("role") == "user":
                latest = msg.get("content", "").strip()
                break

        text = latest.lower()

        # Crisis / serious distress check
        if re.search(r"\b(suicide|kill myself|end my life|self[- ]harm|hurt myself|don'?t want to live|can'?t go on)\b", text):
            return (
                "I'm really glad you didn't keep how heavy this feels all to yourself. You deserve real care and steady support right now. "
                "I'm an AI companion and not a substitute for human help—please consider reaching out to someone you trust, a qualified professional, "
                "or your local crisis/emergency line (such as 988 in the US/Canada, or your local emergency number) right away."
            )

        if shared_journal_context:
            if mode == "think":
                return cls._pick_non_repeating(
                    [
                        "Thank you for trusting me with that entry from your journal. Reading it, it sounds like you've been carrying a lot quietly. What part of what you wrote feels closest to the surface for you right now?",
                        "I've read what you shared from your notebook. Take your time with it—what feels like the kindest way to approach what's sitting on your mind today?",
                    ],
                    history,
                    latest,
                )
            return cls._pick_non_repeating(
                [
                    "Thank you for sharing those pages with me. You put something real into words there, and it makes complete sense why it's been weighing on you. Would you like to just talk more about it, or quietly sit with it for a bit?",
                    "I hear how much thought and feeling went into what you wrote. You don't have to untangle all of it right away—I'm right here listening.",
                ],
                history,
                latest,
            )

        # Short greeting
        if re.fullmatch(r"(hi|hey|hello|heyy+|hii+|good morning|good afternoon|good evening)[!.\s]*", text):
            if mode == "think":
                return cls._pick_non_repeating(
                    [
                        "Hey, I'm really glad you're here. How has today been sitting with you so far?",
                        "Hi there. Take a slow breath—what's been taking up the most space in your head today?",
                    ],
                    history,
                    latest,
                )
            return cls._pick_non_repeating(
                [
                    "Hey, welcome in. How are you holding up right now? Take all the time you need—I'm here to listen.",
                    "Hi there. It's good to have you here in a quiet corner. Whatever kind of day you've had, you can set it down here.",
                ],
                history,
                latest,
            )

        # Everyday check-in / food / routine / dinner / sleep
        if re.search(r"\b(dinner|lunch|breakfast|eat|ate|hungry|food|coffee|tea|sleep|bed|night)\b", text):
            if mode == "think":
                return cls._pick_non_repeating(
                    [
                        "Those small everyday moments matter more than we give them credit for. Have you had a chance to take care of yourself with something warm and comforting today?",
                        "I'm glad you're checking in on the simple things. How is your energy feeling right now as the day winds down?",
                    ],
                    history,
                    latest,
                )
            return cls._pick_non_repeating(
                [
                    "Taking a quiet moment to eat, rest, or just breathe sounds like real care. Tell me about how your day has been feeling—I'm listening.",
                    "Simple moments like dinner or winding down can be a nice pause from everything else. How has the rest of your evening been treating you?",
                ],
                history,
                latest,
            )

        # Tired / exhausted / drained / overwhelmed
        if re.search(r"\b(tired|exhausted|drained|burnt|burnout|overwhelmed|heavy|crowded|too much|stressed|stress)\b", text):
            if mode == "think":
                return cls._pick_non_repeating(
                    [
                        "That sounds genuinely exhausting, and it makes sense that your energy feels low. If you could set just one small thing down for tonight without guilt, what would it be?",
                        "When everything piles up at once, even small choices feel heavy. What feels like the single gentlest thing you could take off your plate right now?",
                    ],
                    history,
                    latest,
                )
            return cls._pick_non_repeating(
                [
                    "I hear how worn out you feel right now. You don't have to push through or fix everything tonight—it's completely okay to just rest here for a minute. Would you like to vent a little more, or just take it easy?",
                    "Carrying that much for so long would drain anyone. Please go gently on yourself right now; I'm right here listening if you want to let more of it out.",
                    "It sounds like you've been holding a lot on your shoulders. You don't have to perform or figure anything out right this second—I'm listening.",
                ],
                history,
                latest,
            )

        # Sad / lonely / crying / hurt / miss
        if re.search(r"\b(sad|lonely|alone|cry|crying|hurt|heartbroken|miss|missed|down|empty|upset|grief)\b", text):
            if mode == "think":
                return cls._pick_non_repeating(
                    [
                        "I'm really sorry it hurts like that right now. You don't have to rush past how you feel—what do you think would feel most comforting to you over the next hour?",
                        "That sounds deeply tender and heavy to sit with. Is there someone in your life—or even a quiet ritual—that usually helps you feel a little less alone?",
                    ],
                    history,
                    latest,
                )
            return cls._pick_non_repeating(
                [
                    "I'm so sorry you're carrying that ache right now. You don't have to brush it off or pretend you're fine here—I'm listening for as long as you want to share.",
                    "That sounds really painful, and it makes sense that it feels heavy. Please be extra gentle with yourself tonight; you're not wrong for feeling this way.",
                    "I hear you, and I'm really glad you let some of that out instead of keeping it bottled up. Want to tell me more about what's been hurting, or just sit quietly together?",
                ],
                history,
                latest,
            )

        # Anxious / worried / scared / nervous / panic
        if re.search(r"\b(anxious|anxiety|worried|worry|scared|afraid|nervous|panic|overthink|overthinking|fear)\b", text):
            if mode == "think":
                return cls._pick_non_repeating(
                    [
                        "When your mind is racing, everything starts to feel urgent all at once. What is the main worry sitting loudest right now, and what part of it is actually asking for attention today versus later?",
                        "It's exhausting when thoughts keep looping. If we slowed down to just the next small hour, what feels steadier or more within your control?",
                    ],
                    history,
                    latest,
                )
            return cls._pick_non_repeating(
                [
                    "It makes complete sense that your mind feels on edge right now. Take one slow breath—nothing is asking you to solve tomorrow this very second. I'm right here listening.",
                    "Having thoughts race like that is so tiring. You're safe to slow down here for a moment; tell me whatever is spinning on your mind if it helps to get it out.",
                    "I hear how unsettled things feel right now. You don't have to talk yourself out of feeling worried—just let it out one piece at a time.",
                ],
                history,
                latest,
            )

        # Decision / confused / stuck
        if re.search(r"\b(decide|decision|confused|stuck|unsure|choice|option|don'?t know what)\b", text):
            if mode == "think":
                return cls._pick_non_repeating(
                    [
                        "Sitting at a crossroads can make everything feel foggy. If you imagine choosing each option a month from now, which one makes your shoulders drop just a little?",
                        "Let's untangle it calmly together. What matters most to you in this decision—peace of mind, growth, or protecting your energy?",
                    ],
                    history,
                    latest,
                )
            return cls._pick_non_repeating(
                [
                    "It's okay not to have the answer ready right away. Sometimes just talking through how both sides feel takes some of the pressure off—would you like to lay it out here, or think through it together?",
                    "Being stuck between choices is really draining. Take your time saying whatever feels messy about it; I'm listening without any rush.",
                ],
                history,
                latest,
            )

        # General empathetic responses (varied, caring, never repeating)
        if mode == "think":
            return cls._pick_non_repeating(
                [
                    "Thank you for putting that into words here. As you look at what you just shared, what part of it feels most important to you right now?",
                    "I hear what you're saying, and it makes sense that it's been on your mind. What kind of support or clarity feels most helpful for you today?",
                    "That sounds like something you've been turning over for a little while. If you step back gently for a second, what do you feel you need most right now?",
                ],
                history,
                latest,
            )

        return cls._pick_non_repeating(
            [
                "Thank you for sharing that honestly here. It makes complete sense that you've been feeling this way, and you don't have to carry it all neatly. Would you like to keep talking through it, or just let it rest here for a bit?",
                "I hear you, and I'm really glad you gave yourself a quiet moment to say that out loud. Take all the space you need—I'm right here listening.",
                "That sounds like a lot to hold on your own. Please go gently with yourself today; if there's more on your chest, I'm here to listen.",
                "Your feelings make sense, even when they feel tangled or hard to explain. You can say as much or as little as you want here.",
            ],
            history,
            latest,
        )


def get_ai_provider() -> AIProvider:
    return GeminiAIProvider()
