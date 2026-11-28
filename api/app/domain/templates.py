from __future__ import annotations

from typing import Literal

TEMPLATES: dict[str, dict[str, str]] = {
    "CONSENT": {
        "ta": "வணக்கம், நான் குரல். டாக்டருக்கு உங்க உடம்பு பத்தி சொல்ல உதவுவேன். இது பதிவு ஆகும், டாக்டர் மட்டும் கேப்பாங்க. சரியா?",
        "en": "Hello, I am Kural. I will help you tell the doctor about your health. This is recorded and only the doctor will hear it. Is that okay?",
    },
    "Q_name_age": {
        "ta": "உங்க பேரும் வயசும் சொல்லுங்க.",
        "en": "Please tell me your name and age.",
    },
    "Q_chief_complaint": {
        "ta": "என்ன பிரச்சனைன்னு உங்க வார்த்தையிலேயே சொல்லுங்க.",
        "en": "Tell me what the problem is, in your own words.",
    },
    "Q_duration": {
        "ta": "இது எத்தனை நாளா இருக்கு?",
        "en": "How many days has this been going on?",
    },
    "YN_duration": {
        "ta": "ஒரு வாரத்துக்கு மேல ஆச்சா? ஆமா இல்லன்னு சொல்லுங்க.",
        "en": "Has it been more than a week? Say yes or no.",
    },
    "Q_severity": {
        "ta": "எவ்வளவு கஷ்டமா இருக்கு? கொஞ்சமா, மிதமா, ரொம்பவா?",
        "en": "How bad is it? A little, medium, or a lot?",
    },
    "YN_severity": {
        "ta": "ரொம்ப கஷ்டமா இருக்கா? ஆமா இல்லன்னு சொல்லுங்க.",
        "en": "Is it very bad? Say yes or no.",
    },
    "Q_associated_symptoms": {
        "ta": "வேற ஏதாவது தொந்தரவு இருக்கா?",
        "en": "Any other problems?",
    },
    "YN_associated_symptoms": {
        "ta": "வேற தொந்தரவு இருக்கா? ஆமா இல்லன்னு சொல்லுங்க.",
        "en": "Any other problems? Say yes or no.",
    },
    "Q_medications": {
        "ta": "இப்போ என்ன மாத்திரை சாப்பிடுறீங்க? ஏதாவது மிஸ் ஆச்சா?",
        "en": "Which tablets do you take now? Did you miss any?",
    },
    "YN_medications": {
        "ta": "தினமும் மாத்திரை சாப்பிடுறீங்களா? ஆமா இல்லன்னு சொல்லுங்க.",
        "en": "Do you take tablets every day? Say yes or no.",
    },
    "Q_allergies": {
        "ta": "ஏதாவது மருந்து ஒத்துக்காதா? அலர்ஜி இருக்கா?",
        "en": "Is there any medicine that does not suit you? Any allergy?",
    },
    "YN_allergies": {
        "ta": "மருந்து அலர்ஜி இருக்கா? ஆமா இல்லன்னு சொல்லுங்க.",
        "en": "Any medicine allergy? Say yes or no.",
    },
    "Q_chronic_conditions": {
        "ta": "சுகர், பிரஷர், ஆஸ்துமா, இதய பிரச்சனை மாதிரி ஏதாவது இருக்கா?",
        "en": "Do you have sugar, BP, asthma or a heart problem?",
    },
    "YN_chronic_conditions": {
        "ta": "சுகர் இல்ல பிரஷர் இருக்கா? ஆமா இல்லன்னு சொல்லுங்க.",
        "en": "Do you have sugar or BP? Say yes or no.",
    },
    "Q_sex": {
        "ta": "நீங்க ஆணா, பெண்ணா?",
        "en": "Are you male or female?",
    },
    "YN_sex": {
        "ta": "நீங்க பெண்ணா? ஆமா இல்லன்னு சொல்லுங்க.",
        "en": "Are you female? Say yes or no.",
    },
    "Q_pregnancy": {
        "ta": "நீங்க இப்போ கர்ப்பமா இருக்கீங்களா?",
        "en": "Are you pregnant now?",
    },
    "YN_pregnancy": {
        "ta": "கர்ப்பமா இருக்கீங்களா? ஆமா இல்லன்னு சொல்லுங்க.",
        "en": "Are you pregnant? Say yes or no.",
    },
    "DIDNT_HEAR": {
        "ta": "சரியா கேக்கல. கொஞ்சம் மெதுவா திரும்ப சொல்லுங்க.",
        "en": "I did not hear that clearly. Please say it again slowly.",
    },
    "MEDICAL_QUESTION": {
        "ta": "அதை டாக்டர் தான் சொல்லுவாங்க.",
        "en": "Only the doctor can answer that.",
    },
    "READBACK_SUFFIX": {
        "ta": "சரியா?",
        "en": "Is that right?",
    },
    "CORRECTION_ASK": {
        "ta": "எது தப்பு? சரியானதை சொல்லுங்க.",
        "en": "What is wrong? Please tell me the correct detail.",
    },
    "TOKEN": {
        "ta": "உங்க டோக்கன் நம்பர் {n}. உட்காருங்க, டாக்டர் கூப்பிடுவாங்க.",
        "en": "Your token number is {n}. Please sit, the doctor will call you.",
    },
    "RED_FLAG": {
        "ta": "இது அவசரமா இருக்கலாம். உடனே எமர்ஜென்சி டெஸ்க்குக்கு போங்க. நர்ஸ்கிட்ட சொல்லிட்டேன்.",
        "en": "This may be urgent. Please go to the emergency desk now. I have told the nurse.",
    },
    "HANDOFF": {
        "ta": "பரவாயில்லை. நர்ஸ் உங்களுக்கு உதவுவாங்க.",
        "en": "That is okay. A nurse will help you.",
    },
    "OTHER_LANGUAGE": {
        "ta": "நர்ஸ் உங்களுக்கு உதவுவாங்க. A nurse will help you.",
        "en": "A nurse will help you.",
    },
}

TEMPLATE_KEYS: tuple[str, ...] = tuple(TEMPLATES.keys())


def say(key: str, lang: Literal["ta", "en"], **kw: object) -> str:
    """Render a fixed spoken template in Tamil or English."""
    text = TEMPLATES[key][lang]
    return text.format(**kw) if kw else text
