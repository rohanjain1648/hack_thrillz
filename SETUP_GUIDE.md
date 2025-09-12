# City Whispers - Complete Setup Guide

Welcome to City Whispers! This guide will help you set up all the amazing features of your location-based emotional connection platform.

## 🚀 Quick Start

1. **OpenAI API Key** (Required for AI features)
2. **Spotify API Credentials** (For mood-based playlists)
3. **Camera Access** (For AR mood visualizations)
4. **Location Services** (For location-based features)

---

## 📱 Core Features Overview

### 🧠 Advanced Mood Detection
- **Text Analysis**: GPT-5 powered sentiment analysis with 12+ emotional states
- **Voice Input**: Whisper speech-to-text for natural voice interaction
- **Voice Responses**: OpenAI TTS reads your mood analysis aloud
- **Embedding System**: Advanced emotion classification (joy, nostalgia, hope, stress, romantic, etc.)

### 🎵 Smart Music Integration
- **Spotify Playlists**: Auto-generated mood-based playlists
- **Real-time Integration**: Connect directly with your Spotify account
- **Contextual Music**: Songs matched to your emotional state

### 🥽 AR Mood Visualization
- **Live Camera**: Real-time augmented reality mood auras
- **Dynamic Colors**: Emotion-specific visual effects
- **Couple Mode**: Shared emotional visualization for partners

### 💕 Location-Based Connection
- **Memory Threads**: Leave heartfelt messages at specific locations
- **Nearby Discovery**: Find love notes and whispers around you
- **Interactive Map**: Explore emotional connections in your area

---

## 🔧 Detailed Setup Instructions

### 1. OpenAI API Configuration

**Required for**: Mood analysis, voice transcription, text-to-speech, conversation starters

1. **Get Your API Key**:
   - Visit [OpenAI Platform](https://platform.openai.com/)
   - Sign up or log in to your account
   - Navigate to "API Keys" section
   - Click "Create new secret key"
   - Copy your key (starts with `sk-...`)

2. **Add to City Whispers**:
   - The system will automatically prompt you for the `OPENAI_API_KEY`
   - Enter your key when prompted
   - The key will be securely stored and used for all AI features

3. **Features Enabled**:
   - ✅ Advanced sentiment analysis with 12+ emotions
   - ✅ Voice-to-text transcription using Whisper
   - ✅ Text-to-speech voice responses
   - ✅ Context-aware conversation starters

### 2. Spotify Integration Setup

**Required for**: Mood-based playlist generation

1. **Create Spotify App**:
   - Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
   - Log in with your Spotify account
   - Click "Create an App"
   - Fill in app details:
     - App name: "City Whispers"
     - Description: "Mood-based playlist generator"
   - Accept terms and create

2. **Get Credentials**:
   - From your app dashboard, note:
     - **Client ID** (public)
     - **Client Secret** (keep private)
   - Add redirect URI: Your Replit app URL + `/callback`

3. **Configure in City Whispers**:
   - The system uses Replit's secure Spotify integration
   - Follow the connection prompts in the app
   - Authorize City Whispers to access your Spotify account

4. **Features Enabled**:
   - ✅ Auto-generated playlists based on your mood
   - ✅ Direct Spotify integration
   - ✅ Curated music matching emotional states

### 3. Camera Access (AR Features)

**Required for**: AR mood visualizations

1. **Browser Permissions**:
   - When prompted, allow camera access
   - Make sure you're using HTTPS (required for camera API)
   - Supported browsers: Chrome, Firefox, Safari, Edge

2. **Features Enabled**:
   - ✅ Live AR mood auras overlaid on camera feed
   - ✅ Real-time emotional visualization
   - ✅ Dynamic color-coded mood display
   - ✅ Couple mode for shared experiences

### 4. Location Services

**Required for**: Location-based memory threads

1. **Enable Location**:
   - Allow location access when prompted
   - Required for placing and discovering memory threads
   - Uses GPS for precise location tracking

2. **Features Enabled**:
   - ✅ Create location-based love notes
   - ✅ Discover nearby emotional connections
   - ✅ Interactive map exploration

---

## 🎯 Feature Guide

### Mood Detection & Analysis

1. **Text Mode**:
   - Type your feelings in the text area
   - Click "Analyze Mood" for instant results
   - Get detailed emotional breakdown with confidence scores

2. **Voice Mode**:
   - Click the microphone icon
   - Speak naturally about your feelings
   - Get both transcription and mood analysis
   - Listen to AI voice response reading your analysis

3. **Advanced Emotions Detected**:
   - Joy, Happiness, Excitement
   - Love, Romantic feelings
   - Serenity, Calm, Peace
   - Hope, Optimism
   - Nostalgia, Melancholy
   - Stress, Anxiety, Frustration
   - And many more nuanced states

### Spotify Playlist Generation

1. **After Mood Analysis**:
   - Click "Generate Playlist" button
   - Wait for AI to curate songs matching your emotion
   - Get direct link to open in Spotify
   - See track previews and artist information

2. **Playlist Features**:
   - 10-30 songs per playlist
   - Emotion-specific curation
   - Direct Spotify integration
   - Shareable playlists

### AR Mood Visualization

1. **Activate AR Mode**:
   - Go to the AR tab
   - Complete mood analysis first
   - Click "Start AR Visualization"
   - Allow camera access

2. **Visual Features**:
   - Color-coded emotional auras
   - Pulsing animations matching mood intensity
   - Floating particles for dynamic effects
   - Real-time overlay on camera feed

### Location-Based Features

1. **Create Memory Thread**:
   - Go to map view
   - Click the floating "+" button
   - Write your heartfelt message
   - Choose privacy settings
   - Message appears at your current location

2. **Discover Messages**:
   - Explore the interactive map
   - See nearby emotional connections
   - Read anonymous heartfelt messages
   - Feel the shared human experience

---

## 🔒 Privacy & Security

### Data Protection
- All AI processing uses secure, encrypted connections
- Location data stored locally when possible
- Messages can be set to expire automatically
- No personal data shared without explicit consent

### API Key Security
- Keys stored securely using Replit's secret management
- Never exposed in client-side code
- Encrypted transmission for all API calls
- Automatic key rotation support

---

## 🛠 Troubleshooting

### Common Issues

**Mood Analysis Not Working**:
- Check OpenAI API key is properly set
- Ensure you have API credits available
- Try refreshing the page

**Voice Features Not Working**:
- Allow microphone access in browser
- Check microphone is working in other apps
- Use Chrome/Firefox for best compatibility

**Spotify Integration Issues**:
- Re-authorize your Spotify connection
- Check your Spotify account is active
- Ensure app permissions are granted

**AR Not Starting**:
- Allow camera access when prompted
- Use supported browser (Chrome recommended)
- Check camera is not being used by other apps

**Location Not Working**:
- Enable location services in browser
- Allow location access for the site
- Try refreshing page if location seems stuck

### Performance Tips

1. **For Best Experience**:
   - Use modern browser (Chrome 90+, Firefox 88+, Safari 14+)
   - Stable internet connection for AI features
   - Good lighting for AR camera features
   - Quiet environment for voice input

2. **Mobile Optimization**:
   - Works on iOS Safari and Android Chrome
   - Touch-optimized interface
   - Responsive design for all screen sizes

---

## 🌟 Advanced Features

### Couple Mode
- Share emotional states with your partner
- Synchronized mood visualizations
- Connected AR experiences
- Relationship insight analytics

### Conversation Starters
- AI-generated discussion prompts
- Based on your current emotional state
- Context-aware suggestions
- Designed to deepen connections

### Memory Analytics
- Track emotional patterns over time
- Mood history and insights
- Personal growth indicators
- Relationship dynamics analysis

---

## 📞 Support

If you encounter any issues or need help setting up features:

1. Check this guide for common solutions
2. Ensure all API keys are properly configured  
3. Try refreshing the page or clearing browser cache
4. Check browser console for any error messages

---

## 🎉 You're All Set!

Once you've completed the setup:

1. ✅ OpenAI integration for AI-powered mood analysis
2. ✅ Spotify connected for mood-based playlists  
3. ✅ Camera access enabled for AR visualizations
4. ✅ Location services active for memory threads

Enjoy exploring the beautiful intersection of technology and human emotion with City Whispers! 💕

---

*City Whispers - Where digital hearts connect through shared spaces and authentic emotions.*