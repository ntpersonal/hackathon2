"""
Google Text-to-Speech (gTTS) Service
Simple and fast text-to-speech using Google's TTS API
"""

import os
import uuid
import time
from datetime import datetime, timedelta
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from gtts import gTTS
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Initialize Flask app
app = Flask(__name__)
CORS(app)

# Configuration
AUDIO_DIR = os.path.join(os.path.dirname(__file__), 'generated_audio')
MAX_FILE_AGE_HOURS = int(os.getenv('MAX_FILE_AGE_HOURS', 24))
PORT = int(os.getenv('PORT', 5001))

# Create audio directory if it doesn't exist
os.makedirs(AUDIO_DIR, exist_ok=True)

print("=" * 60)
print("🎙️  Google Text-to-Speech Service")
print("=" * 60)
print(f"✅ Service initialized successfully!")
print(f"📁 Audio directory: {AUDIO_DIR}")
print(f"⏰ File retention: {MAX_FILE_AGE_HOURS} hours")
print(f"🌐 Starting service on port {PORT}...")
print("=" * 60)


def cleanup_old_files():
    """Remove audio files older than MAX_FILE_AGE_HOURS"""
    try:
        now = datetime.now()
        cutoff_time = now - timedelta(hours=MAX_FILE_AGE_HOURS)
        
        deleted_count = 0
        for filename in os.listdir(AUDIO_DIR):
            filepath = os.path.join(AUDIO_DIR, filename)
            if os.path.isfile(filepath):
                file_time = datetime.fromtimestamp(os.path.getmtime(filepath))
                if file_time < cutoff_time:
                    os.remove(filepath)
                    deleted_count += 1
        
        if deleted_count > 0:
            print(f"🗑️  Cleaned up {deleted_count} old audio files")
    except Exception as e:
        print(f"⚠️  Error during cleanup: {str(e)}")


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'Google Text-to-Speech',
        'timestamp': datetime.now().isoformat()
    }), 200


@app.route('/generate_audio', methods=['POST'])
def generate_audio():
    """
    Generate audio from text using Google TTS
    
    Request body:
    {
        "text": "Text to convert to speech",
        "lang": "en" (optional, default: en),
        "slow": false (optional, default: false)
    }
    """
    try:
        data = request.get_json()
        
        # Validate input
        if not data or 'text' not in data:
            return jsonify({
                'error': 'Missing required field: text'
            }), 400
        
        text = data['text']
        lang = data.get('lang', 'en')
        slow = data.get('slow', False)
        
        # Validate text length
        if len(text) > 5000:
            return jsonify({
                'error': 'Text too long. Maximum 5000 characters.'
            }), 400
        
        if len(text.strip()) == 0:
            return jsonify({
                'error': 'Text cannot be empty'
            }), 400
        
        print(f"🎤 Generating audio for text (length: {len(text)}, lang: {lang})")
        start_time = time.time()
        
        # Generate unique filename
        audio_id = str(uuid.uuid4())
        filename = f"audio_{audio_id}.mp3"
        filepath = os.path.join(AUDIO_DIR, filename)
        
        # Generate speech using gTTS
        tts = gTTS(text=text, lang=lang, slow=slow)
        tts.save(filepath)
        
        generation_time = time.time() - start_time
        print(f"✅ Audio generated in {generation_time:.2f}s: {filename}")
        
        # Cleanup old files
        cleanup_old_files()
        
        return jsonify({
            'success': True,
            'audio_id': audio_id,
            'filename': filename,
            'text_length': len(text),
            'language': lang,
            'generation_time': round(generation_time, 2),
            'timestamp': datetime.now().isoformat()
        }), 200
        
    except Exception as e:
        print(f"❌ Error generating audio: {str(e)}")
        return jsonify({
            'error': f'Failed to generate audio: {str(e)}'
        }), 500


@app.route('/download_audio/<audio_id>', methods=['GET'])
def download_audio(audio_id):
    """Download generated audio file"""
    try:
        filename = f"audio_{audio_id}.mp3"
        filepath = os.path.join(AUDIO_DIR, filename)
        
        if not os.path.exists(filepath):
            return jsonify({
                'error': 'Audio file not found'
            }), 404
        
        return send_file(
            filepath,
            mimetype='audio/mpeg',
            as_attachment=True,
            download_name=filename
        )
        
    except Exception as e:
        print(f"❌ Error downloading audio: {str(e)}")
        return jsonify({
            'error': f'Failed to download audio: {str(e)}'
        }), 500


@app.route('/delete_audio/<audio_id>', methods=['DELETE'])
def delete_audio(audio_id):
    """Delete audio file"""
    try:
        filename = f"audio_{audio_id}.mp3"
        filepath = os.path.join(AUDIO_DIR, filename)
        
        if not os.path.exists(filepath):
            return jsonify({
                'error': 'Audio file not found'
            }), 404
        
        os.remove(filepath)
        print(f"🗑️  Deleted audio file: {filename}")
        
        return jsonify({
            'success': True,
            'message': 'Audio file deleted successfully'
        }), 200
        
    except Exception as e:
        print(f"❌ Error deleting audio: {str(e)}")
        return jsonify({
            'error': f'Failed to delete audio: {str(e)}'
        }), 500


@app.route('/list_audio', methods=['GET'])
def list_audio():
    """List all generated audio files"""
    try:
        files = []
        for filename in os.listdir(AUDIO_DIR):
            if filename.endswith('.mp3'):
                filepath = os.path.join(AUDIO_DIR, filename)
                audio_id = filename.replace('audio_', '').replace('.mp3', '')
                
                files.append({
                    'audio_id': audio_id,
                    'filename': filename,
                    'size': os.path.getsize(filepath),
                    'created_at': datetime.fromtimestamp(
                        os.path.getctime(filepath)
                    ).isoformat()
                })
        
        return jsonify({
            'success': True,
            'count': len(files),
            'files': files
        }), 200
        
    except Exception as e:
        print(f"❌ Error listing audio files: {str(e)}")
        return jsonify({
            'error': f'Failed to list audio files: {str(e)}'
        }), 500


if __name__ == '__main__':
    print("\n🚀 Service is ready to accept requests!")
    print(f"📍 Health check: http://localhost:{PORT}/health")
    print(f"📍 Generate audio: POST http://localhost:{PORT}/generate_audio")
    print("=" * 60 + "\n")
    
    app.run(
        host='0.0.0.0',
        port=PORT,
        debug=os.getenv('DEBUG', 'False').lower() == 'true'
    )
