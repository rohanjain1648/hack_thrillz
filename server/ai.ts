import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface MoodAnalysis {
  emotion: string;
  intensity: number; // 0-1
  confidence: number; // 0-1
  keywords: string[];
  description: string;
  embedding?: number[]; // mood embedding vector
  emotionCategory: 'positive' | 'negative' | 'neutral' | 'complex';
  subEmotions?: string[]; // secondary emotions detected
}

export interface CoupleBlendResult {
  blendedMood: string;
  explanation: string;
  conversationStarters: string[];
  activities: string[];
}

export async function analyzeMoodFromText(text: string): Promise<MoodAnalysis> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `You are an expert emotion analyst specializing in nuanced human emotions for intimate connections. Focus on detecting these specific emotions and their variations:
          
          PRIMARY EMOTIONS: joy, nostalgia, hope, stress, love, excitement, melancholy, serenity, anticipation, longing, gratitude, vulnerability, wonder, contentment, passion, wistfulness, euphoria, tenderness, anxiety, bliss
          
          Analyze the emotional tone and create a detailed emotional profile. Respond with JSON in this exact format:
          {
            "emotion": "primary emotion from the list above",
            "intensity": number between 0-1,
            "confidence": number between 0-1,
            "keywords": ["array", "of", "emotional", "keywords"],
            "description": "poetic, intimate description of the emotional state",
            "emotionCategory": "positive|negative|neutral|complex",
            "subEmotions": ["array", "of", "secondary", "emotions", "detected"]
          }`
        },
        {
          role: "user",
          content: text
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    
    return {
      emotion: result.emotion || 'neutral',
      intensity: Math.max(0, Math.min(1, result.intensity || 0.5)),
      confidence: Math.max(0, Math.min(1, result.confidence || 0.7)),
      keywords: result.keywords || [],
      description: result.description || 'Neutral emotional state',
      emotionCategory: result.emotionCategory || 'neutral',
      subEmotions: result.subEmotions || []
    };
  } catch (error) {
    console.error('Mood analysis error:', error);
    return {
      emotion: 'neutral',
      intensity: 0.5,
      confidence: 0.3,
      keywords: [],
      description: 'Unable to analyze mood',
      emotionCategory: 'neutral',
      subEmotions: []
    };
  }
}

export async function transcribeAudio(audioBuffer: Buffer): Promise<string> {
  try {
    // Create a temporary file-like object from buffer
    const audioFile = new File([audioBuffer], 'audio.webm', { type: 'audio/webm' });
    
    const transcription = await openai.audio.transcriptions.create({
      file: audioFile,
      model: "whisper-1",
      language: "en"
    });

    return transcription.text;
  } catch (error) {
    console.error('Transcription error:', error);
    throw new Error('Failed to transcribe audio');
  }
}

export async function blendCoupleMoods(mood1: MoodAnalysis, mood2: MoodAnalysis): Promise<CoupleBlendResult> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `You are a relationship and emotional intelligence expert. Given two people's moods, create a "mood blend" that helps them connect and find common ground.

          Respond with JSON in this exact format:
          {
            "blendedMood": "descriptive mood that represents both emotions",
            "explanation": "explanation of how these moods complement each other",
            "conversationStarters": ["array", "of", "3-4", "conversation starters"],
            "activities": ["array", "of", "3-4", "suggested activities"]
          }`
        },
        {
          role: "user",
          content: `Person 1: ${mood1.emotion} (intensity: ${mood1.intensity}, description: ${mood1.description})
          Person 2: ${mood2.emotion} (intensity: ${mood2.intensity}, description: ${mood2.description})`
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    
    return {
      blendedMood: result.blendedMood || 'Harmonious connection',
      explanation: result.explanation || 'Your moods create a beautiful balance',
      conversationStarters: result.conversationStarters || ['How are you feeling right now?'],
      activities: result.activities || ['Take a walk together', 'Share a quiet moment']
    };
  } catch (error) {
    console.error('Couple blend error:', error);
    return {
      blendedMood: 'Connected',
      explanation: 'Your unique moods create an interesting dynamic',
      conversationStarters: ['What\'s on your mind?', 'How has your day been?'],
      activities: ['Have a heartfelt conversation', 'Do something creative together']
    };
  }
}

export async function generateConversationStarters(mood: MoodAnalysis): Promise<string[]> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `You are a conversation expert. Generate 4-5 thoughtful conversation starters based on someone's current emotional state. These should help deepen connections and encourage meaningful dialogue.

          Respond with JSON in this exact format:
          {
            "starters": ["array", "of", "conversation", "starters"]
          }`
        },
        {
          role: "user",
          content: `Current mood: ${mood.emotion} (intensity: ${mood.intensity})
          Description: ${mood.description}
          Keywords: ${mood.keywords.join(', ')}`
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.8
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    return result.starters || [
      'What\'s something that made you smile today?',
      'How are you really feeling right now?',
      'What\'s been on your mind lately?'
    ];
  } catch (error) {
    console.error('Conversation starters error:', error);
    return [
      'What\'s something that made you smile today?',
      'How are you really feeling right now?',
      'What\'s been on your mind lately?'
    ];
  }
}

// Text-to-Speech for voice feedback
export async function generateSpeech(text: string, voice: 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer' = 'nova'): Promise<ArrayBuffer> {
  try {
    const response = await openai.audio.speech.create({
      model: 'tts-1',
      voice: voice,
      input: text,
      response_format: 'mp3'
    });

    return await response.arrayBuffer();
  } catch (error) {
    console.error('TTS generation error:', error);
    throw new Error('Failed to generate speech');
  }
}

// Generate empathetic voice responses for mood analysis
export async function generateMoodVoiceResponse(mood: MoodAnalysis): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `You are a warm, empathetic voice assistant for an intimate love notes app. Create a gentle, supportive voice response acknowledging someone's emotional state. Keep it under 50 words, warm but not overly cheerful. Match the tone to their emotion.`
        },
        {
          role: "user",
          content: `The person is feeling ${mood.emotion} with ${Math.round(mood.intensity * 100)}% intensity. ${mood.description}`
        }
      ],
      temperature: 0.7
    });

    return response.choices[0].message.content || `I sense you're feeling ${mood.emotion}. Your emotions are valid and beautiful.`;
  } catch (error) {
    console.error('Voice response generation error:', error);
    return `I sense you're feeling ${mood.emotion}. Your emotions are valid and beautiful.`;
  }
}

// Generate mood embeddings for sophisticated tracking
export async function generateMoodEmbedding(mood: MoodAnalysis): Promise<number[]> {
  try {
    // Create a text representation of the mood for embedding
    const moodText = `${mood.emotion} emotion with ${mood.intensity} intensity. ${mood.description}. Keywords: ${mood.keywords.join(', ')}. Category: ${mood.emotionCategory}`;
    
    const response = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: moodText
    });

    return response.data[0].embedding;
  } catch (error) {
    console.error('Embedding generation error:', error);
    return [];
  }
}