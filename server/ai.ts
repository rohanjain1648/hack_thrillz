import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface MoodAnalysis {
  emotion: string;
  intensity: number; // 0-1
  confidence: number; // 0-1
  keywords: string[];
  description: string;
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
          content: `You are an expert emotion analyst. Analyze the emotional tone and mood from the given text. 
          Respond with JSON in this exact format:
          {
            "emotion": "primary emotion (happy, sad, anxious, excited, calm, frustrated, romantic, nostalgic, etc.)",
            "intensity": number between 0-1,
            "confidence": number between 0-1,
            "keywords": ["array", "of", "emotional", "keywords"],
            "description": "brief description of the emotional state"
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
      description: result.description || 'Neutral emotional state'
    };
  } catch (error) {
    console.error('Mood analysis error:', error);
    return {
      emotion: 'neutral',
      intensity: 0.5,
      confidence: 0.3,
      keywords: [],
      description: 'Unable to analyze mood'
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