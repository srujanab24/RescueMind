import math
import re

CATEGORIES = ["Fire", "Road Accident", "Medical Emergency", "Flood", "Building Collapse", "Missing Person", "Other"]

KEYWORDS = {
    "Fire": ["fire", "smoke", "burning", "flame", "blaze"],
    "Road Accident": ["accident", "collision", "crash", "vehicle", "hit", "road"],
    "Medical Emergency": ["medical", "collapsed", "unconscious", "injury", "bleeding", "breathing", "heart"],
    "Flood": ["flood", "waterlogging", "water logged", "overflow", "inundation"],
    "Building Collapse": ["collapse", "collapsed building", "rubble", "building fell", "structure fell"],
    "Missing Person": ["missing", "lost person", "cannot find", "disappeared"]
}

def analyze_report(title: str, description: str, chosen_category: str, existing: list):
    text = f"{title} {description}".lower()
    matched = []
    for category, words in KEYWORDS.items():
        score = sum(1 for word in words if re.search(r"\b" + re.escape(word) + r"\b", text))
        if score:
            matched.append((score, category))
    predicted = max(matched)[1] if matched else chosen_category
    # Advisory priority heuristic. Not a severity diagnosis.
    critical_terms = ["trapped", "unconscious", "multiple injured", "building collapse", "large fire", "severe bleeding"]
    high_terms = ["injured", "smoke", "collision", "bleeding", "fire", "flood"]
    if any(term in text for term in critical_terms):
        priority = "Critical"
    elif any(term in text for term in high_terms):
        priority = "High"
    elif predicted in ("Medical Emergency", "Building Collapse"):
        priority = "High"
    else:
        priority = "Medium"
    tokens = set(re.findall(r"[a-z]{3,}", text))
    duplicates = []
    for item in existing:
        other = set(re.findall(r"[a-z]{3,}", f"{item.title} {item.description}".lower()))
        union = tokens | other
        similarity = len(tokens & other) / len(union) if union else 0
        if similarity >= 0.28:
            duplicates.append({"code": item.code, "similarity": round(similarity, 2)})
    summary = f"Keyword-assisted suggestion: {predicted} · suggested attention: {priority}. Confirm category, severity and facts with an authorized operator."
    if duplicates:
        summary += f" {len(duplicates)} possible text match(es) found; review manually before linking reports."
    return predicted, priority, summary, duplicates

def haversine_km(lat1, lon1, lat2, lon2):
    radius = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2-lat1)
    dl = math.radians(lon2-lon1)
    a = math.sin(dp/2)**2 + math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
    return round(2*radius*math.asin(math.sqrt(a)), 2)
