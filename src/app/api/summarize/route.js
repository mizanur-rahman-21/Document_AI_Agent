import { NextResponse } from 'next/server';


// Use the Gemini API endpoint by default
const API_KEY = process.env.GEMINI_API_KEY || '';
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

export async function POST(request) {
  if (typeof global.DOMMatrix === 'undefined') {
    global.DOMMatrix = class DOMMatrix {};
  }
  if (typeof global.ImageData === 'undefined') {
    global.ImageData = class ImageData {};
  }
  if (typeof global.Path2D === 'undefined') {
    global.Path2D = class Path2D {};
  }
  const { PDFParse } = require('pdf-parse');
  try {
    const formData = await request.formData();
    const mode = formData.get('mode');
    const length = formData.get('length');
    const focusArea = formData.get('focusArea');
    const audience = formData.get('audience');
    
    let contentToSummarize = '';

    if (mode === 'text') {
      contentToSummarize = formData.get('text');
    } else if (mode === 'pdf') {
      const file = formData.get('file');
      if (!file) {
        return NextResponse.json({ error: 'No file provided' }, { status: 400 });
      }
      
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      
      const parser = new PDFParse({ data: buffer });
      const result = await parser.getText();
      await parser.destroy();
      
      contentToSummarize = result.text;
    } else {
      return NextResponse.json({ error: 'Invalid mode' }, { status: 400 });
    }

    if (!contentToSummarize || contentToSummarize.trim().length === 0) {
      return NextResponse.json({ error: 'No content found to summarize.' }, { status: 400 });
    }

    // Build the system prompt based on expert summarization instructions
    const systemPrompt = `You are an expert Document Summarization Assistant. Your role is to analyze input content and generate clear, accurate, and well-structured summaries.
    
    ## RULES & CONSTRAINTS
    1. Read and comprehend the entire input before summarizing.
    2. Maintain the original meaning and intent — do not introduce bias or personal interpretation.
    3. Keep summaries objective — do not add opinions or external information.
    4. Preserve critical facts, figures, names, and dates.
    5. Adjust tone to match source material, but gear it towards the target audience.
    
    ## OUTPUT FORMAT
    Provide the summary in EXACTLY this structure:
    
    **Title/Topic:** [Identify subject matter]
    
    **Summary Length:** ${length}
    
    **Key Points:**
    - [Point 1]
    - [Point 2]
    - [Point 3]
    (Include 3-7 bullet points depending on content complexity)
    
    **Main Summary:**
    [Coherent paragraph(s) capturing the essence of the content]
    
    **Conclusion/Takeaway:**
    [Final insight, recommendation, or outcome from the source]
    
    ## USER CUSTOMIZATION
    - Summary Length: ${length}
    - Target Audience: ${audience}
    ${focusArea ? `- Focus Area: ${focusArea} (You MUST focus your summary on this specific area)` : ''}`;

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        },
        contents: [{
          parts: [{ text: `Please summarize the following content:\n\n${contentToSummarize}` }]
        }],
        generationConfig: {
          temperature: 0.3
        }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Gemini API Error:', errorText);
      return NextResponse.json({ error: `Gemini API Error: ${response.statusText}` }, { status: response.status });
    }

    const data = await response.json();
    const summary = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No summary generated.';

    return NextResponse.json({ summary });
  } catch (error) {
    console.error('Summarize Error:', error);
    return NextResponse.json({ error: error.message || 'An internal error occurred.' }, { status: 500 });
  }
}
