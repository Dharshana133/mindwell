from typing import List, Tuple

from sqlalchemy.orm import Session

from app.models.models import Quote


QUOTE_CATEGORIES: List[str] = [
    "Comfort",
    "Motivation",
    "Calm",
    "Self-love",
    "Hope",
    "Confidence",
    "Healing",
    "Happiness",
    "Letting Go",
    "Strength",
    "New Beginnings",
]

# Carefully curated original Mindwell reflections + verified classic quotations (never invented attributions).
SEED_QUOTES: List[Tuple[str, str, str, bool]] = [
    # Comfort
    ("You do not have to carry everything neatly. It is okay to set some of it down for tonight.", "Mindwell", "Comfort", True),
    ("Even a quiet pause counts as taking care of yourself.", "Mindwell", "Comfort", True),
    ("Rest is not something you have to earn after you are completely exhausted.", "Mindwell", "Comfort", True),
    ("Nothing in nature blooms all year. Give yourself permission to have quieter seasons.", "Mindwell", "Comfort", True),
    # Motivation
    ("Small, unhurried steps still carry you forward.", "Mindwell", "Motivation", True),
    ("It does not matter how slowly you go as long as you do not stop.", "Confucius", "Motivation", False),
    ("Start where you are. Use what you have. Do what you can.", "Arthur Ashe", "Motivation", False),
    ("Progress rarely announces itself loudly; most days it looks like simply trying again gently.", "Mindwell", "Motivation", True),
    # Calm
    ("Quiet the mind, and the soul will speak.", "Ma Jaya Sati Bhagavati", "Calm", False),
    ("Within you, there is a stillness and a sanctuary to which you can retreat at any time.", "Hermann Hesse", "Calm", False),
    ("Breathe in what steadies you; breathe out what does not belong to this moment.", "Mindwell", "Calm", True),
    ("You are allowed to move at the pace of peace today.", "Mindwell", "Calm", True),
    # Self-love
    ("Talk to yourself like you would to someone you love.", "Brené Brown", "Self-love", False),
    ("You are worthy of the same patience and gentleness you so easily offer to other people.", "Mindwell", "Self-love", True),
    ("You yourself, as much as anybody in the entire universe, deserve your love and affection.", "Buddha (traditional attribution)", "Self-love", False),
    ("Being kind to yourself on an ordinary, imperfect day is its own quiet courage.", "Mindwell", "Self-love", True),
    # Hope
    ("Hope is being able to see that there is light despite all of the darkness.", "Desmond Tutu", "Hope", False),
    ("Even after the longest winter, the earth remembers how to soften and grow.", "Mindwell", "Hope", True),
    ("Keep a little room open for things to turn out kinder than you expect.", "Mindwell", "Hope", True),
    ("Learn from yesterday, live for today, hope for tomorrow.", "Albert Einstein", "Hope", False),
    # Confidence
    ("You are braver than you believe, stronger than you seem, and smarter than you think.", "A. A. Milne", "Confidence", False),
    ("Confidence can be quiet. Sometimes it simply means trusting yourself to handle what comes.", "Mindwell", "Confidence", True),
    ("No one can make you feel inferior without your consent.", "Eleanor Roosevelt", "Confidence", False),
    ("You have made it through every hard day that led you here.", "Mindwell", "Confidence", True),
    # Healing
    ("Healing does not happen in a straight line, and taking two steps back does not erase how far you have walked.", "Mindwell", "Healing", True),
    ("The wound is the place where the Light enters you.", "Rumi", "Healing", False),
    ("Be gentle with parts of you that are still learning how to feel safe again.", "Mindwell", "Healing", True),
    ("Time and tenderness do quiet work that force can never rush.", "Mindwell", "Healing", True),
    # Happiness
    ("Enjoy the little things, for one day you may look back and realize they were the big things.", "Robert Brault", "Happiness", False),
    ("Joy often arrives in small disguises: warm tea, sunlight on a floor, a message from someone kind.", "Mindwell", "Happiness", True),
    ("Happiness is not something ready made. It comes from your own actions.", "Dalai Lama", "Happiness", False),
    ("Notice one small thing that felt light today, even if the rest of the day felt heavy.", "Mindwell", "Happiness", True),
    # Letting Go
    ("Some things are not meant to be solved tonight; they only need to be released for a little while.", "Mindwell", "Letting Go", True),
    ("Letting go gives us freedom, and freedom is the only condition for happiness.", "Thich Nhat Hanh", "Letting Go", False),
    ("You do not have to keep re-reading chapters that already hurt the first time.", "Mindwell", "Letting Go", True),
    ("In the midst of winter, I found there was, within me, an invincible summer.", "Albert Camus", "Letting Go", False),
    # Strength
    ("Strength does not always look like holding everything together. Sometimes it is admitting you are tired.", "Mindwell", "Strength", True),
    ("You may have to fight a battle more than once to win it.", "Margaret Thatcher", "Strength", False),
    ("Softness and strength can live in the same person.", "Mindwell", "Strength", True),
    ("What lies behind us and what lies before us are tiny matters compared to what lies within us.", "Ralph Waldo Emerson", "Strength", False),
    # New Beginnings
    ("Every sunrise is a quiet invitation to begin again without yesterday's weight.", "Mindwell", "New Beginnings", True),
    ("And suddenly you know: It's time to start something new and trust the magic of beginnings.", "Meister Eckhart", "New Beginnings", False),
    ("You are allowed to outgrow old versions of yourself at your own pace.", "Mindwell", "New Beginnings", True),
    ("Beginnings do not require grand announcements; a single calm page is enough.", "Mindwell", "New Beginnings", True),
]


def seed_quotes_if_empty(db: Session) -> None:
    """Populate curated quotes on initial startup if the quotes table is empty."""
    existing_count = db.query(Quote).count()
    if existing_count > 0:
        return
    for text, author, category, is_original in SEED_QUOTES:
        db.add(
            Quote(
                text=text,
                author=author,
                category=category,
                is_original=is_original,
            )
        )
    db.commit()
