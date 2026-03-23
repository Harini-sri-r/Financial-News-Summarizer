// Initialize PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';

// --- Keywords Configuration ---
const FINANCIAL_KEYWORDS = [
    "revenue", "growth", "loss", "investment", "market", "stocks", 
    "profit", "dividend", "yield", "earnings", "capital", "bull", 
    "bear", "shares", "equity", "valuation", "inflation", "interest",
    "assets", "liabilities", "cash flow", "margin", "forecast"
];

// --- DOM Elements ---
const newsInput = document.getElementById('news-input');
const fileUpload = document.getElementById('file-upload');
const fileNameDisplay = document.getElementById('file-name-display');
const summarizeBtn = document.getElementById('summarize-btn');
const outputSection = document.getElementById('output-section');
const keywordsContainer = document.getElementById('keywords-container');
const summaryContent = document.getElementById('summary-content');
const originalContent = document.getElementById('original-content');

// --- Event Listeners ---
fileUpload.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) {
        fileNameDisplay.textContent = "No file chosen";
        return;
    }

    fileNameDisplay.textContent = file.name;
    summarizeBtn.textContent = "Processing File...";
    summarizeBtn.disabled = true;

    try {
        let extractedText = "";
        if (file.type === "application/pdf" || file.name.endsWith('.pdf')) {
            extractedText = await extractTextFromPDF(file);
        } else if (file.type === "text/plain" || file.name.endsWith('.txt')) {
            extractedText = await extractTextFromTXT(file);
        } else {
            alert("Please upload a valid TXT or PDF file.");
        }

        if (extractedText) {
            newsInput.value = extractedText;
        }
    } catch (error) {
        console.error("Error reading file:", error);
        alert("Failed to read the file.");
    } finally {
        summarizeBtn.textContent = "✨ Summarize";
        summarizeBtn.disabled = false;
    }
});

summarizeBtn.addEventListener('click', () => {
    const text = newsInput.value.trim();
    if (!text) {
        alert("Please paste some text or upload a file first.");
        return;
    }

    processText(text);
});

// --- File Extraction Functions ---
function extractTextFromTXT(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = (e) => reject(e);
        reader.readAsText(file);
    });
}

async function extractTextFromPDF(file) {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
    let fullText = "";

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(" ");
        fullText += pageText + " ";
    }
    return fullText;
}

// --- Summarization Logic ---
function processText(rawText) {
    // 1. Text Preprocessing: Remove extra spaces and newlines
    let cleanText = rawText.replace(/\s+/g, ' ').trim();

    // 2. Split text into sentences
    // Using simple regex to split by period, exclamation, or question mark followed by space
    const sentences = cleanText.match(/[^.!?]+[.!?]+/g) || [cleanText];
    if (sentences.length === 0) return;

    // 3. Score Sentences & Detect Keywords
    const detectedKeywords = new Set();
    const scoredSentences = sentences.map((sentence, index) => {
        let score = 0;
        const lowerSentence = sentence.toLowerCase();
        
        FINANCIAL_KEYWORDS.forEach(keyword => {
            const regex = new RegExp(`\\b${keyword}\\b`, 'i');
            if (regex.test(sentence)) {
                score++;
                detectedKeywords.add(keyword);
            }
        });

        return { text: sentence.trim(), originalIndex: index, score: score };
    });

    // 4. Extractive Summarization
    // Sort by score descending
    const sortedByScore = [...scoredSentences].sort((a, b) => b.score - a.score);
    
    // Pick top 2-3 sentences based on total length, here we use top 3 or length of sentences
    const numSentences = Math.min(3, sentences.length);
    const topSentences = sortedByScore.slice(0, numSentences);

    // Sort back by original index to maintain chronological order in summary
    topSentences.sort((a, b) => a.originalIndex - b.originalIndex);
    const summaryText = topSentences.map(s => s.text).join(" ");

    // 5. Highlight Important Sentences in Original Text
    let highlightedHTML = cleanText;
    topSentences.forEach(s => {
        // Escape special regex characters in the sentence safely
        const escapedSentence = s.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // Replace safely in the HTML
        const regex = new RegExp(escapedSentence, 'g');
        highlightedHTML = highlightedHTML.replace(regex, `<mark>${s.text}</mark>`);
    });

    // 6. Output Generation
    renderOutput(detectedKeywords, summaryText, highlightedHTML);
}

// --- UI Rendering ---
function renderOutput(keywords, summary, highlightedText) {
    // Show Output Section
    outputSection.classList.remove('hidden');

    // Render Keywords
    keywordsContainer.innerHTML = '';
    if (keywords.size > 0) {
        keywords.forEach(kw => {
            const span = document.createElement('span');
            span.classList.add('tag');
            span.textContent = kw.charAt(0).toUpperCase() + kw.slice(1);
            keywordsContainer.appendChild(span);
        });
    } else {
        keywordsContainer.innerHTML = '<span style="color: #94a3b8; font-size: 0.9rem;">No specific financial terms detected.</span>';
    }

    // Render Summary
    summaryContent.textContent = summary;

    // Render Highlighted Original Text
    originalContent.innerHTML = highlightedText;
    
    // Smooth scroll to output
    outputSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
