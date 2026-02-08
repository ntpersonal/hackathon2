# 🎙️ Google Text-to-Speech (gTTS) Service

Simple and fast text-to-speech microservice using Google's TTS API.

## Features

- ✅ **Simple Setup** - Just 3 dependencies (Flask, gTTS, python-dotenv)
- ✅ **Fast Generation** - Audio generated in seconds
- ✅ **Multiple Languages** - Supports 100+ languages via Google TTS
- ✅ **No GPU Required** - Works on any machine with internet
- ✅ **Auto Cleanup** - Automatically deletes old audio files
- ✅ **RESTful API** - Easy integration with any backend

## Quick Start

### 1. Install Dependencies

```bash
# Create virtual environment
python -m venv venv

# Activate it
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 2. Start Service

```bash
python app.py
```

Service will start on `http://localhost:5001`

### 3. Test It

```bash
# Health check
curl http://localhost:5001/health

# Generate audio
curl -X POST http://localhost:5001/generate_audio \
  -H "Content-Type: application/json" \
  -d '{"text": "Hello, this is a test!"}'
```

## API Endpoints

### Health Check
```http
GET /health
```

**Response:**
```json
{
  "status": "healthy",
  "service": "Google Text-to-Speech",
  "timestamp": "2026-02-07T10:30:00"
}
```

### Generate Audio
```http
POST /generate_audio
Content-Type: application/json

{
  "text": "Text to convert to speech",
  "lang": "en",
  "slow": false
}
```

**Parameters:**
- `text` (required): Text to convert (max 5000 characters)
- `lang` (optional): Language code (default: "en")
  - Examples: "en" (English), "fr" (French), "es" (Spanish), "de" (German), "ar" (Arabic)
- `slow` (optional): Slow speech speed (default: false)

**Response:**
```json
{
  "success": true,
  "audio_id": "550e8400-e29b-41d4-a716-446655440000",
  "filename": "audio_550e8400-e29b-41d4-a716-446655440000.mp3",
  "text_length": 25,
  "language": "en",
  "generation_time": 1.23,
  "timestamp": "2026-02-07T10:30:00"
}
```

### Download Audio
```http
GET /download_audio/{audio_id}
```

Downloads the MP3 file.

### Delete Audio
```http
DELETE /delete_audio/{audio_id}
```

### List Audio Files
```http
GET /list_audio
```

**Response:**
```json
{
  "success": true,
  "count": 5,
  "files": [
    {
      "audio_id": "550e8400-e29b-41d4-a716-446655440000",
      "filename": "audio_550e8400-e29b-41d4-a716-446655440000.mp3",
      "size": 45678,
      "created_at": "2026-02-07T10:30:00"
    }
  ]
}
```

## Supported Languages

gTTS supports 100+ languages. Common examples:

| Language | Code | Language | Code |
|----------|------|----------|------|
| English | en | French | fr |
| Spanish | es | German | de |
| Arabic | ar | Chinese | zh-CN |
| Japanese | ja | Korean | ko |
| Russian | ru | Portuguese | pt |
| Italian | it | Dutch | nl |

[Full list of language codes](https://cloud.google.com/text-to-speech/docs/voices)

## Configuration

Create `.env` file (optional):

```env
PORT=5001
MAX_FILE_AGE_HOURS=24
DEBUG=False
```

## Testing Examples

### Using curl

```bash
# English
curl -X POST http://localhost:5001/generate_audio \
  -H "Content-Type: application/json" \
  -d '{"text": "Hello world!"}'

# French
curl -X POST http://localhost:5001/generate_audio \
  -H "Content-Type: application/json" \
  -d '{"text": "Bonjour le monde!", "lang": "fr"}'

# Slow speech
curl -X POST http://localhost:5001/generate_audio \
  -H "Content-Type: application/json" \
  -d '{"text": "This is slow speech", "slow": true}'
```

### Using Python

```python
import requests

# Generate audio
response = requests.post('http://localhost:5001/generate_audio', json={
    'text': 'Hello, this is a test!',
    'lang': 'en'
})

data = response.json()
audio_id = data['audio_id']

# Download audio
audio_response = requests.get(f'http://localhost:5001/download_audio/{audio_id}')
with open('output.mp3', 'wb') as f:
    f.write(audio_response.content)
```

### Using JavaScript

```javascript
// Generate audio
const response = await fetch('http://localhost:5001/generate_audio', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    text: 'Hello, this is a test!',
    lang: 'en'
  })
});

const data = await response.json();
const audioId = data.audio_id;

// Download and play
const audioResponse = await fetch(`http://localhost:5001/download_audio/${audioId}`);
const audioBlob = await audioResponse.blob();
const audioUrl = URL.createObjectURL(audioBlob);

const audio = new Audio(audioUrl);
audio.play();
```

## File Management

- Audio files are stored in `generated_audio/` directory
- Files older than 24 hours are automatically deleted
- Change retention period with `MAX_FILE_AGE_HOURS` environment variable

## Troubleshooting

### "No module named 'gtts'"

```bash
# Make sure virtual environment is activated
venv\Scripts\activate  # Windows
source venv/bin/activate  # Linux/Mac

# Reinstall dependencies
pip install -r requirements.txt
```

### "Connection error" or "Network error"

gTTS requires internet connection to work. Check your network connection.

### Port already in use

Change port in `.env` file:
```env
PORT=5002
```

## Production Deployment

### Using systemd (Linux)

Create `/etc/systemd/system/gtts-service.service`:

```ini
[Unit]
Description=Google TTS Service
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/path/to/voicecraft-service
Environment="PATH=/path/to/voicecraft-service/venv/bin"
ExecStart=/path/to/voicecraft-service/venv/bin/python app.py
Restart=always

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl enable gtts-service
sudo systemctl start gtts-service
```

### Using Docker

```dockerfile
FROM python:3.9-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
EXPOSE 5001

CMD ["python", "app.py"]
```

Build and run:
```bash
docker build -t gtts-service .
docker run -p 5001:5001 gtts-service
```

## Advantages of gTTS

✅ **Simple** - No complex model loading  
✅ **Fast** - Audio generated in 1-2 seconds  
✅ **Lightweight** - Only 3 dependencies  
✅ **No GPU** - Works on any machine  
✅ **Good Quality** - Google's TTS is high quality  
✅ **Multi-language** - 100+ languages supported  
✅ **Free** - No API keys or costs  

## Limitations

⚠️ **Requires Internet** - Needs connection to Google's servers  
⚠️ **Rate Limits** - Google may rate limit excessive requests  
⚠️ **Voice Options** - Limited voice customization  

## Alternative: Offline TTS

If you need offline TTS, consider `pyttsx3`:

```bash
pip install pyttsx3
```

```python
import pyttsx3

engine = pyttsx3.init()
engine.say("Hello world")
engine.runAndWait()
```

## Support

For issues or questions:
1. Check logs in console output
2. Verify internet connection
3. Ensure dependencies are installed
4. Check port 5001 is not blocked

---

**Ready to use! 🎉 Simple, fast, and effective text-to-speech!**
