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

# 15+ carefully curated original Mindwell reflections and verified classic quotations per category (165 total).
SEED_QUOTES: List[Tuple[str, str, str, bool]] = [
    # --- Comfort (15) ---
    ("You do not have to carry everything neatly. It is okay to set some of it down for tonight.", "Mindwell", "Comfort", True),
    ("Even a quiet pause counts as taking care of yourself.", "Mindwell", "Comfort", True),
    ("Rest is not something you have to earn after you are completely exhausted.", "Mindwell", "Comfort", True),
    ("Nothing in nature blooms all year. Give yourself permission to have quieter seasons.", "Mindwell", "Comfort", True),
    ("You are allowed to take today one small hour at a time.", "Mindwell", "Comfort", True),
    ("There is no rush to have everything figured out before you go to sleep tonight.", "Mindwell", "Comfort", True),
    ("It makes sense that you feel tired when you have been holding so much quietly.", "Mindwell", "Comfort", True),
    ("Warm tea, soft blankets, and a slower evening are real forms of care.", "Mindwell", "Comfort", True),
    ("You do not need to explain why today felt heavy for it to deserve gentleness.", "Mindwell", "Comfort", True),
    ("Doing the bare minimum on a hard day is still showing up for yourself.", "Mindwell", "Comfort", True),
    ("You can be a work in progress and still deserve kindness right now.", "Mindwell", "Comfort", True),
    ("Sometimes the kindest thing you can offer yourself is simply to stop pushing.", "Mindwell", "Comfort", True),
    ("Feelings are visitors; they do not ask you to build them a permanent house.", "Mindwell", "Comfort", True),
    ("Give your shoulders permission to drop and your breath permission to soften.", "Mindwell", "Comfort", True),
    ("No matter how loud the day felt, this quiet corner belongs to you.", "Mindwell", "Comfort", True),

    # --- Motivation (15) ---
    ("Small, unhurried steps still carry you forward.", "Mindwell", "Motivation", True),
    ("It does not matter how slowly you go as long as you do not stop.", "Confucius", "Motivation", False),
    ("Start where you are. Use what you have. Do what you can.", "Arthur Ashe", "Motivation", False),
    ("Progress rarely announces itself loudly; most days it looks like simply trying again gently.", "Mindwell", "Motivation", True),
    ("The secret of getting ahead is getting started.", "Mark Twain", "Motivation", False),
    ("You do not have to see the whole staircase, just take the first step.", "Martin Luther King Jr.", "Motivation", False),
    ("Action may not always bring happiness; but there is no happiness without action.", "Benjamin Disraeli", "Motivation", False),
    ("Little by little, a little becomes a lot.", "Tanzanian Proverb", "Motivation", False),
    ("Focus on the next gentle step rather than the entire mountain.", "Mindwell", "Motivation", True),
    ("Consistency built with patience lasts longer than bursts built on pressure.", "Mindwell", "Motivation", True),
    ("Well begun is half done.", "Aristotle", "Motivation", False),
    ("Do not wait for ideal conditions; even five quiet minutes can move something meaningful.", "Mindwell", "Motivation", True),
    ("Every effort you plant quietly today makes tomorrow a little lighter.", "Mindwell", "Motivation", True),
    ("Success is the sum of small efforts, repeated day in and day out.", "Robert Collier", "Motivation", False),
    ("Keep going at a pace your heart can actually sustain.", "Mindwell", "Motivation", True),

    # --- Calm (15) ---
    ("Quiet the mind, and the soul will speak.", "Ma Jaya Sati Bhagavati", "Calm", False),
    ("Within you, there is a stillness and a sanctuary to which you can retreat at any time.", "Hermann Hesse", "Calm", False),
    ("Breathe in what steadies you; breathe out what does not belong to this moment.", "Mindwell", "Calm", True),
    ("You are allowed to move at the pace of peace today.", "Mindwell", "Calm", True),
    ("Nothing can bring you peace but yourself.", "Ralph Waldo Emerson", "Calm", False),
    ("Peace comes from within. Do not seek it without.", "Buddha (traditional attribution)", "Calm", False),
    ("Adopt the pace of nature: her secret is patience.", "Ralph Waldo Emerson", "Calm", False),
    ("Inhale peace, exhale tension; nothing else is required for the next ten seconds.", "Mindwell", "Calm", True),
    ("Silence is not empty; it is full of answers.", "Unknown", "Calm", False),
    ("Let your thoughts drift past like clouds instead of trying to catch every one.", "Mindwell", "Calm", True),
    ("Slow down—the world can wait while you catch your breath.", "Mindwell", "Calm", True),
    ("Calmness is the cradle of power.", "Josiah Gilbert Holland", "Calm", False),
    ("Notice five quiet details in the room around you and let your mind land there.", "Mindwell", "Calm", True),
    ("Not every urgent thought deserves your immediate energy.", "Mindwell", "Calm", True),
    ("Stillness is where your nervous system remembers it is safe.", "Mindwell", "Calm", True),

    # --- Self-love (15) ---
    ("Talk to yourself like you would to someone you love.", "Brené Brown", "Self-love", False),
    ("You are worthy of the same patience and gentleness you so easily offer to other people.", "Mindwell", "Self-love", True),
    ("You yourself, as much as anybody in the entire universe, deserve your love and affection.", "Buddha (traditional attribution)", "Self-love", False),
    ("Being kind to yourself on an ordinary, imperfect day is its own quiet courage.", "Mindwell", "Self-love", True),
    ("To love oneself is the beginning of a lifelong romance.", "Oscar Wilde", "Self-love", False),
    ("Love yourself first and everything else falls into line.", "Lucille Ball", "Self-love", False),
    ("You do not need to shrink yourself to make others comfortable.", "Mindwell", "Self-love", True),
    ("Your worth does not rise and fall with your productivity.", "Mindwell", "Self-love", True),
    ("Treat your mistakes like evidence of learning, not proof of failure.", "Mindwell", "Self-love", True),
    ("Owning our story and loving ourselves through that process is the bravest thing that we'll ever do.", "Brené Brown", "Self-love", False),
    ("Speak gently to the parts of you that are still trying their best.", "Mindwell", "Self-love", True),
    ("You are allowed to take up space, ask for care, and change your mind.", "Mindwell", "Self-love", True),
    ("Self-compassion is simply giving yourself the grace you already know how to give others.", "Mindwell", "Self-love", True),
    ("Be proud of how softly you kept going when no one saw how hard it was.", "Mindwell", "Self-love", True),
    ("You are enough even on the days you feel half-finished.", "Mindwell", "Self-love", True),

    # --- Hope (15) ---
    ("Hope is being able to see that there is light despite all of the darkness.", "Desmond Tutu", "Hope", False),
    ("Even after the longest winter, the earth remembers how to soften and grow.", "Mindwell", "Hope", True),
    ("Keep a little room open for things to turn out kinder than you expect.", "Mindwell", "Hope", True),
    ("Learn from yesterday, live for today, hope for tomorrow.", "Albert Einstein", "Hope", False),
    ("Hope is the thing with feathers that perches in the soul.", "Emily Dickinson", "Hope", False),
    ("Where there is life, there is hope.", "Cicero", "Hope", False),
    ("Everything that is done in the world is done by hope.", "Martin Luther", "Hope", False),
    ("There are far, far better things ahead than any we leave behind.", "C. S. Lewis", "Hope", False),
    ("A single small lantern is enough to show the next few feet of road.", "Mindwell", "Hope", True),
    ("Tomorrow has not happened yet, and it still holds room for good surprises.", "Mindwell", "Hope", True),
    ("Once you choose hope, anything's possible.", "Christopher Reeve", "Hope", False),
    ("Even quiet hope—the kind that simply says 'maybe'—still counts.", "Mindwell", "Hope", True),
    ("Dark nights have never yet stopped the morning from arriving.", "Mindwell", "Hope", True),
    ("You have not met all the people who will love you or seen all the days that will feel light.", "Mindwell", "Hope", True),
    ("Hold on softly to the possibility that better chapters are already on their way.", "Mindwell", "Hope", True),

    # --- Confidence (15) ---
    ("You are braver than you believe, stronger than you seem, and smarter than you think.", "A. A. Milne", "Confidence", False),
    ("Confidence can be quiet. Sometimes it simply means trusting yourself to handle what comes.", "Mindwell", "Confidence", True),
    ("No one can make you feel inferior without your consent.", "Eleanor Roosevelt", "Confidence", False),
    ("You have made it through every hard day that led you here.", "Mindwell", "Confidence", True),
    ("Believe you can and you're halfway there.", "Theodore Roosevelt", "Confidence", False),
    ("With realization of one's own potential and self-confidence in one's ability, one can build a better world.", "Dalai Lama", "Confidence", False),
    ("Trust your own voice, even when it speaks softly.", "Mindwell", "Confidence", True),
    ("Self-trust is the first secret of success.", "Ralph Waldo Emerson", "Confidence", False),
    ("You do not need everyone's approval to know your choices matter.", "Mindwell", "Confidence", True),
    ("Remind yourself how many things you once worried about that you eventually handled.", "Mindwell", "Confidence", True),
    ("Confidence grows each time you keep a small promise to yourself.", "Mindwell", "Confidence", True),
    ("Act as if what you do makes a difference. It does.", "William James", "Confidence", False),
    ("Your perspective has value because no one else has lived your exact story.", "Mindwell", "Confidence", True),
    ("You do not have to be the loudest person in the room to stand firmly in who you are.", "Mindwell", "Confidence", True),
    ("Courage doesn't always roar. Sometimes courage is the quiet voice at the end of the day saying, 'I will try again tomorrow.'", "Mary Anne Radmacher", "Confidence", False),

    # --- Healing (15) ---
    ("Healing does not happen in a straight line, and taking two steps back does not erase how far you have walked.", "Mindwell", "Healing", True),
    ("The wound is the place where the Light enters you.", "Rumi", "Healing", False),
    ("Be gentle with parts of you that are still learning how to feel safe again.", "Mindwell", "Healing", True),
    ("Time and tenderness do quiet work that force can never rush.", "Mindwell", "Healing", True),
    ("Out of suffering have emerged the strongest souls; the most massive characters are seared with scars.", "Kahlil Gibran", "Healing", False),
    ("Healing takes courage, and we all have courage, even if we have to dig a little to find it.", "Tori Amos", "Healing", False),
    ("You are allowed to grieve what hurt you without rushing to find a silver lining.", "Mindwell", "Healing", True),
    ("Some days healing looks like breakthroughs; most days it looks like drinking water and resting.", "Mindwell", "Healing", True),
    ("Give yourself the patience you would give someone recovering from a long journey.", "Mindwell", "Healing", True),
    ("Although the world is full of suffering, it is also full of the overcoming of it.", "Helen Keller", "Healing", False),
    ("Old hurts can still ache when the weather changes; that does not mean you are broken.", "Mindwell", "Healing", True),
    ("Your heart knows how to mend slowly when given quietness and truth.", "Mindwell", "Healing", True),
    ("Noticing what hurts is often the first gentle step toward tending to it.", "Mindwell", "Healing", True),
    ("You are not behind because your healing takes its own honest time.", "Mindwell", "Healing", True),
    ("Turn your wounds into wisdom.", "Oprah Winfrey", "Healing", False),

    # --- Happiness (15) ---
    ("Enjoy the little things, for one day you may look back and realize they were the big things.", "Robert Brault", "Happiness", False),
    ("Joy often arrives in small disguises: warm tea, sunlight on a floor, a message from someone kind.", "Mindwell", "Happiness", True),
    ("Happiness is not something ready made. It comes from your own actions.", "Dalai Lama", "Happiness", False),
    ("Notice one small thing that felt light today, even if the rest of the day felt heavy.", "Mindwell", "Happiness", True),
    ("For every minute you are angry you lose sixty seconds of happiness.", "Ralph Waldo Emerson", "Happiness", False),
    ("Happiness depends upon ourselves.", "Aristotle", "Happiness", False),
    ("Folks are usually about as happy as they make their minds up to be.", "Abraham Lincoln", "Happiness", False),
    ("The most wasted of all days is one without laughter.", "Nicolas Chamfort", "Happiness", False),
    ("Let yourself smile at ordinary moments without waiting for a special occasion.", "Mindwell", "Happiness", True),
    ("Small joys collected gently over time quietly reshape a whole season.", "Mindwell", "Happiness", True),
    ("Whoever is happy will make others happy too.", "Anne Frank", "Happiness", False),
    ("There is only one happiness in this life, to love and be loved.", "George Sand", "Happiness", False),
    ("Pay attention to the songs, places, and people that make your shoulders relax.", "Mindwell", "Happiness", True),
    ("You do not need a perfect life to enjoy a peaceful afternoon.", "Mindwell", "Happiness", True),
    ("Sometimes joy is as simple as laughing unexpectedly in the middle of a normal Tuesday.", "Mindwell", "Happiness", True),

    # --- Letting Go (15) ---
    ("Some things are not meant to be solved tonight; they only need to be released for a little while.", "Mindwell", "Letting Go", True),
    ("Letting go gives us freedom, and freedom is the only condition for happiness.", "Thich Nhat Hanh", "Letting Go", False),
    ("You do not have to keep re-reading chapters that already hurt the first time.", "Mindwell", "Letting Go", True),
    ("In the midst of winter, I found there was, within me, an invincible summer.", "Albert Camus", "Letting Go", False),
    ("You can only lose what you cling to.", "Buddha (traditional attribution)", "Letting Go", False),
    ("Cry. Forgive. Learn. Move on. Let your tears water the seeds of your future happiness.", "Steve Maraboli", "Letting Go", False),
    ("Release what you cannot control so you have room to hold what matters.", "Mindwell", "Letting Go", True),
    ("Forgiving yourself for what you did not know before is part of moving forward.", "Mindwell", "Letting Go", True),
    ("Accept what is, let go of what was, and have faith in what will be.", "Sonia Ricotti", "Letting Go", False),
    ("Not every unfinished conversation needs a final reply for you to find peace.", "Mindwell", "Letting Go", True),
    ("Letting go does not mean what happened didn't matter; it means it no longer gets to steer your today.", "Mindwell", "Letting Go", True),
    ("When I let go of what I am, I become what I might be.", "Lao Tzu", "Letting Go", False),
    ("Set down the weight of yesterday's regrets; today asks for gentler hands.", "Mindwell", "Letting Go", True),
    ("Allow yourself to outgrow expectations that never truly fit you.", "Mindwell", "Letting Go", True),
    ("Peace begins the moment you stop fighting the past.", "Mindwell", "Letting Go", True),

    # --- Strength (15) ---
    ("Strength does not always look like holding everything together. Sometimes it is admitting you are tired.", "Mindwell", "Strength", True),
    ("You may have to fight a battle more than once to win it.", "Margaret Thatcher", "Strength", False),
    ("Softness and strength can live in the same person.", "Mindwell", "Strength", True),
    ("What lies behind us and what lies before us are tiny matters compared to what lies within us.", "Ralph Waldo Emerson", "Strength", False),
    ("He who conquers others is strong; he who conquers himself is mighty.", "Lao Tzu", "Strength", False),
    ("That which does not kill us makes us stronger.", "Friedrich Nietzsche", "Strength", False),
    ("The oak fought the wind and was broken, the willow bent when it must and survived.", "Robert Jordan", "Strength", False),
    ("Asking for help when you need it takes real quiet strength.", "Mindwell", "Strength", True),
    ("You have survived 100 percent of the days you thought you could not get through.", "Mindwell", "Strength", True),
    ("Strength does not come from physical capacity. It comes from an indomitable will.", "Mahatma Gandhi", "Strength", False),
    ("Resilience is not never breaking down; it is gently gathering yourself back up.", "Mindwell", "Strength", True),
    ("You are allowed to be tender and still be deeply resilient.", "Mindwell", "Strength", True),
    ("A bend in the road is not the end of the road unless you fail to make the turn.", "Helen Keller", "Strength", False),
    ("Quiet endurance often goes unseen, yet it builds mountains.", "Mindwell", "Strength", True),
    ("Never give up, for that is just the place and time that the tide will turn.", "Harriet Beecher Stowe", "Strength", False),

    # --- New Beginnings (15) ---
    ("Every sunrise is a quiet invitation to begin again without yesterday's weight.", "Mindwell", "New Beginnings", True),
    ("And suddenly you know: It's time to start something new and trust the magic of beginnings.", "Meister Eckhart", "New Beginnings", False),
    ("You are allowed to outgrow old versions of yourself at your own pace.", "Mindwell", "New Beginnings", True),
    ("Beginnings do not require grand announcements; a single calm page is enough.", "Mindwell", "New Beginnings", True),
    ("Every new beginning comes from some other beginning's end.", "Seneca", "New Beginnings", False),
    ("The beginning is the most important part of the work.", "Plato", "New Beginnings", False),
    ("Do not be afraid to start over; this time you are starting from experience.", "Mindwell", "New Beginnings", True),
    ("It is never too late to be what you might have been.", "George Eliot", "New Beginnings", False),
    ("Today is a blank sheet, and you get to decide the tone of the first line.", "Mindwell", "New Beginnings", True),
    ("Change is how life gently makes space for things that fit who you are becoming.", "Mindwell", "New Beginnings", True),
    ("What we call the beginning is often the end. And to make an end is to make a beginning.", "T. S. Eliot", "New Beginnings", False),
    ("Fresh starts can happen on a random afternoon, not just on Mondays or New Year's.", "Mindwell", "New Beginnings", True),
    ("Leave room for curiosity about what comes next.", "Mindwell", "New Beginnings", True),
    ("Each breath is a small reset button waiting quietly inside you.", "Mindwell", "New Beginnings", True),
    ("Walk toward the next chapter softly, carrying only what serves you.", "Mindwell", "New Beginnings", True),
]


def seed_quotes_if_empty(db: Session) -> None:
    """Ensure all curated seed quotes exist in the database without duplicating existing rows."""
    existing_keys = {(q.text, q.category) for q in db.query(Quote.text, Quote.category).all()}
    added = 0
    for text, author, category, is_original in SEED_QUOTES:
        if (text, category) not in existing_keys:
            db.add(
                Quote(
                    text=text,
                    author=author,
                    category=category,
                    is_original=is_original,
                )
            )
            added += 1
    if added > 0:
        db.commit()
