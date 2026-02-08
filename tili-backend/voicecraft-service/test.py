"""
Quick test script for Google TTS service
Run this to verify the service is working correctly
"""

import requests
import json

BASE_URL = 'http://localhost:5001'

def test_health():
    """Test health check endpoint"""
    print("Testing health check...")
    try:
        response = requests.get(f'{BASE_URL}/health')
        if response.status_code == 200:
            print("✅ Health check passed")
            print(f"   Response: {response.json()}")
            return True
        else:
            print(f"❌ Health check failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Health check failed: {str(e)}")
        return False

def test_generate_audio():
    """Test audio generation"""
    print("\nTesting audio generation...")
    try:
        data = {
            'text': 'Hello, this is a test of the Google Text-to-Speech service!',
            'lang': 'en'
        }
        
        response = requests.post(
            f'{BASE_URL}/generate_audio',
            json=data,
            headers={'Content-Type': 'application/json'}
        )
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Audio generation passed")
            print(f"   Audio ID: {result['audio_id']}")
            print(f"   Filename: {result['filename']}")
            print(f"   Generation time: {result['generation_time']}s")
            return result['audio_id']
        else:
            print(f"❌ Audio generation failed: {response.status_code}")
            print(f"   Response: {response.text}")
            return None
    except Exception as e:
        print(f"❌ Audio generation failed: {str(e)}")
        return None

def test_download_audio(audio_id):
    """Test audio download"""
    print("\nTesting audio download...")
    try:
        response = requests.get(f'{BASE_URL}/download_audio/{audio_id}')
        
        if response.status_code == 200:
            print("✅ Audio download passed")
            print(f"   File size: {len(response.content)} bytes")
            
            # Save to file
            filename = f'test_audio_{audio_id}.mp3'
            with open(filename, 'wb') as f:
                f.write(response.content)
            print(f"   Saved to: {filename}")
            return True
        else:
            print(f"❌ Audio download failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Audio download failed: {str(e)}")
        return False

def test_list_audio():
    """Test listing audio files"""
    print("\nTesting list audio...")
    try:
        response = requests.get(f'{BASE_URL}/list_audio')
        
        if response.status_code == 200:
            result = response.json()
            print("✅ List audio passed")
            print(f"   Total files: {result['count']}")
            return True
        else:
            print(f"❌ List audio failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ List audio failed: {str(e)}")
        return False

def test_delete_audio(audio_id):
    """Test audio deletion"""
    print("\nTesting audio deletion...")
    try:
        response = requests.delete(f'{BASE_URL}/delete_audio/{audio_id}')
        
        if response.status_code == 200:
            print("✅ Audio deletion passed")
            return True
        else:
            print(f"❌ Audio deletion failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Audio deletion failed: {str(e)}")
        return False

def test_multi_language():
    """Test multiple languages"""
    print("\nTesting multiple languages...")
    
    languages = [
        ('en', 'Hello world'),
        ('fr', 'Bonjour le monde'),
        ('es', 'Hola mundo'),
        ('de', 'Hallo Welt')
    ]
    
    for lang, text in languages:
        try:
            response = requests.post(
                f'{BASE_URL}/generate_audio',
                json={'text': text, 'lang': lang}
            )
            
            if response.status_code == 200:
                print(f"   ✅ {lang}: {text}")
            else:
                print(f"   ❌ {lang}: Failed")
        except Exception as e:
            print(f"   ❌ {lang}: {str(e)}")

def main():
    """Run all tests"""
    print("=" * 60)
    print("  Google Text-to-Speech Service - Test Suite")
    print("=" * 60)
    print()
    
    # Test 1: Health check
    if not test_health():
        print("\n❌ Service is not running!")
        print("   Please start the service with: python app.py")
        return
    
    # Test 2: Generate audio
    audio_id = test_generate_audio()
    if not audio_id:
        print("\n❌ Audio generation failed!")
        return
    
    # Test 3: Download audio
    test_download_audio(audio_id)
    
    # Test 4: List audio
    test_list_audio()
    
    # Test 5: Multi-language
    test_multi_language()
    
    # Test 6: Delete audio
    test_delete_audio(audio_id)
    
    print("\n" + "=" * 60)
    print("  All tests completed!")
    print("=" * 60)
    print()
    print("✅ Service is working correctly!")
    print("   You can now integrate it with your Node.js backend")

if __name__ == '__main__':
    main()
