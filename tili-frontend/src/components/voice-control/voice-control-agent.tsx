// src/sections/voice-control-button-llama.tsx

import type { LlamaResponse } from 'src/services/llama-service';

import { useNavigate } from 'react-router-dom';
import { useRef, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Fade from '@mui/material/Fade';
import Alert from '@mui/material/Alert';
import Tooltip from '@mui/material/Tooltip';
import { alpha } from '@mui/material/styles';
import Snackbar from '@mui/material/Snackbar';
import IconButton from '@mui/material/IconButton';
import CircularProgress from '@mui/material/CircularProgress';

import { LlamaService } from 'src/services/llama-service';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

interface VoiceControlButtonProps {
  onCommandExecuted?: (command: string, result: LlamaResponse) => void;
  llamaUrl?: string;
}

export function VoiceControlButton({ 
  onCommandExecuted,
  llamaUrl = 'http://localhost:11434' 
}: VoiceControlButtonProps) {
  const navigate = useNavigate();
  const [command, setCommand] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [llamaConnected, setLlamaConnected] = useState(false);
  
  const recognitionRef = useRef<any>(null);
  const llamaServiceRef = useRef<LlamaService>(new LlamaService(llamaUrl));

  // Test Llama connection on mount
  useEffect(() => {
    llamaServiceRef.current.testConnection().then(setLlamaConnected);
  }, []);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = async (event: any) => {
      const spokenCommand = event.results[0][0].transcript;
      console.log('Voice command:', spokenCommand);
      
      setCommand(spokenCommand);
      setIsListening(false);
      setIsProcessing(true);
      
      try {
        // Send to Llama for processing
        const result = await llamaServiceRef.current.processCommand(spokenCommand);
        console.log('Llama response:', result);
        
        setIsProcessing(false);
        setShowFeedback(true);
        setTimeout(() => setShowFeedback(false), 3000);
        
        // Execute the action
        executeAction(result);
        
        if (onCommandExecuted) {
          onCommandExecuted(spokenCommand, result);
        }
      } catch (err) {
        setIsProcessing(false);
        setError('Failed to process command with AI');
        console.error('Llama processing error:', err);
      }
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
      setIsProcessing(false);
      
      if (event.error === 'not-allowed') {
        setError('Microphone permission denied');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    // Cleanup function
    // eslint-disable-next-line consistent-return
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, [onCommandExecuted]);

  const executeAction = (result: LlamaResponse) => {
    console.log('Executing action:', result);

    // Navigate to route
    if (result.intent === 'navigate' && result.route) {
      navigate(result.route);
    }
    // Execute actions
    else if (result.intent === 'action' || result.action) {
      switch (result.action) {
        case 'refresh':
          window.location.reload();
          break;
        case 'back':
          navigate(-1);
          break;
        case 'forward':
          navigate(1);
          break;
        case 'create_task':
          // You can dispatch an event or call a function here
          window.dispatchEvent(new CustomEvent('create-task', { 
            detail: result.parameters 
          }));
          break;
        case 'create_meeting':
          window.dispatchEvent(new CustomEvent('create-meeting', { 
            detail: result.parameters 
          }));
          break;
        default:
          console.log('Unknown action:', result.action);
      }
    }
    // Handle unknown intent
    else if (result.intent === 'unknown') {
      setError('Sorry, I didn\'t understand that command');
    }
  };

  const toggleListening = () => {
    if (!recognitionRef.current) return;
    
    if (!llamaConnected) {
      setError('AI service not connected. Please check if Llama is running.');
      return;
    }
    
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setCommand('');
      setShowFeedback(false);
      setError(null);
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.error('Error starting recognition:', err);
        setError('Failed to start voice recognition');
      }
    }
  };

  if (!isSupported) {
    return null;
  }

  return (
    <>
      <Box
        sx={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: 1200,
        }}
      >
        {/* Feedback Chip */}
        <Fade in={showFeedback && !isProcessing}>
          <Chip
            label={`✓ ${command}`}
            color="success"
            sx={{
              position: 'absolute',
              bottom: 70,
              right: 0,
              maxWidth: 300,
              boxShadow: (theme) => theme.customShadows.z8,
            }}
          />
        </Fade>

        {/* Processing Indicator */}
        <Fade in={isProcessing}>
          <Chip
            label="AI processing..."
            color="warning"
            icon={<CircularProgress size={16} color="inherit" />}
            sx={{
              position: 'absolute',
              bottom: 70,
              right: 0,
              boxShadow: (theme) => theme.customShadows.z8,
            }}
          />
        </Fade>

        {/* Listening Indicator */}
        <Fade in={isListening}>
          <Chip
            label="Listening..."
            color="error"
            icon={<Iconify icon="solar:phone-bold" width={16} />}
            sx={{
              position: 'absolute',
              bottom: 70,
              right: 0,
              boxShadow: (theme) => theme.customShadows.z8,
            }}
          />
        </Fade>

        {/* Connection Status */}
        {!llamaConnected && (
          <Chip
            label="AI offline"
            size="small"
            color="error"
            sx={{
              position: 'absolute',
              bottom: 70,
              right: 0,
              boxShadow: (theme) => theme.customShadows.z8,
            }}
          />
        )}

        {/* Microphone Button */}
        <Tooltip 
          title={
            !llamaConnected 
              ? 'AI service not connected' 
              : isListening 
              ? 'Stop listening' 
              : 'Voice command (Natural language)'
          }
          placement="left"
        >
          <IconButton
            onClick={toggleListening}
            disabled={!llamaConnected || isProcessing}
            sx={{
              width: 56,
              height: 56,
              bgcolor: isListening ? 'error.main' : llamaConnected ? 'primary.main' : 'grey.500',
              color: 'white',
              boxShadow: (theme) => theme.customShadows.z20,
              transition: 'all 0.3s ease',
              '&:hover': {
                bgcolor: isListening ? 'error.dark' : llamaConnected ? 'primary.dark' : 'grey.600',
                transform: llamaConnected ? 'scale(1.1)' : 'none',
                boxShadow: (theme) => theme.customShadows.z24,
              },
              '&:disabled': {
                bgcolor: 'grey.500',
                color: 'white',
                opacity: 0.6,
              },
              ...(isListening && {
                animation: 'pulse 1.5s ease-in-out infinite',
                '@keyframes pulse': {
                  '0%': {
                    boxShadow: (theme) => `0 0 0 0 ${alpha(theme.palette.error.main, 0.7)}`,
                  },
                  '70%': {
                    boxShadow: (theme) => `0 0 0 10px ${alpha(theme.palette.error.main, 0)}`,
                  },
                  '100%': {
                    boxShadow: (theme) => `0 0 0 0 ${alpha(theme.palette.error.main, 0)}`,
                  },
                },
              }),
            }}
          >
            {isProcessing ? (
              <CircularProgress size={28} color="inherit" />
            ) : (
              <Iconify 
                icon="solar:phone-bold"
                width={28}
              />
            )}
          </IconButton>
        </Tooltip>
      </Box>

      {/* Error Snackbar */}
      <Snackbar
        open={!!error}
        autoHideDuration={4000}
        onClose={() => setError(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      </Snackbar>
    </>
  );
}