import re

def summarize_financial_news(text):
    # Core Keywords
    FINANCIAL_KEYWORDS = [
        "revenue", "growth", "loss", "investment", "market", "stocks", 
        "profit", "dividend", "yield", "earnings", "capital", "bull", 
        "bear", "shares", "equity", "valuation", "inflation", "interest",
        "assets", "liabilities", "cash flow", "margin", "forecast"
    ]
    
    # 1. Preprocess: remove extra spaces
    clean_text = re.sub(r'\s+', ' ', text).strip()
    
    # 2. Split into sentences
    # Basic logic to split on '.', '!', or '?'
    sentences = re.split(r'(?<=[.!?])\s+', clean_text)
    sentences = [s.strip() for s in sentences if s.strip()]
    
    if not sentences:
        return "No clear sentences to summarize.", []
        
    # 3. Score sentences and detect keywords
    detected_keywords = set()
    scored_sentences = []
    
    for i, sentence in enumerate(sentences):
        score = 0
        for keyword in FINANCIAL_KEYWORDS:
            # Word boundary regex check to avoid matching parts of words (like "bear" in "bears")
            if re.search(r'\b' + re.escape(keyword) + r'\b', sentence, re.IGNORECASE):
                score += 1
                detected_keywords.add(keyword)
                
        scored_sentences.append({
            'text': sentence,
            'index': i,
            'score': score
        })
        
    # 4. Extractive Summarization
    # Sort by score descending
    sorted_by_score = sorted(scored_sentences, key=lambda x: x['score'], reverse=True)
    
    # Pick top 2-3 sentences
    num_sentences = min(3, len(sentences))
    top_sentences = sorted_by_score[:num_sentences]
    
    # Sort back by original index to maintain chronological order
    top_sentences = sorted(top_sentences, key=lambda x: x['index'])
    
    summary = " ".join([s['text'] for s in top_sentences])
    
    return summary, list(detected_keywords)

if __name__ == "__main__":
    sample_news = """
    The company reported huge revenue growth this quarter.
    However, the loss in investment was also significant.
    The overall market look bears a positive outline.
    Profit margin increased. Shares are doing well.
    """
    
    print("Original Text:")
    print(sample_news.strip())
    print("-" * 40)
    
    summary, keywords = summarize_financial_news(sample_news)
    
    print(f"Detected Keywords: {keywords}")
    print("\nSummary:")
    print(summary)
