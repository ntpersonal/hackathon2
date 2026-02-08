// src/sections/voice-control-advanced.tsx

import type { LlamaResponse } from 'src/services/llama-service';

import { useNavigate } from 'react-router-dom';
import { useRef, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Fade from '@mui/material/Fade';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import { alpha } from '@mui/material/styles';
import Snackbar from '@mui/material/Snackbar';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import CircularProgress from '@mui/material/CircularProgress';

import { LlamaService } from 'src/services/llama-service';
import { ActionExecutor } from 'src/services/action-executor';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

interface VoiceControlAdvancedProps {
  onCommandExecuted?: (command: string, result: any) => void;
  llamaUrl?: string;
}

export function VoiceControlAdvanced({ 
  onCommandExecuted,
  llamaUrl = 'http://localhost:11434' 
}: VoiceControlAdvancedProps) {
  const navigate = useNavigate();
  const [command, setCommand] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [llamaConnected, setLlamaConnected] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    action: LlamaResponse | null;
    command: string;
  }>({ open: false, action: null, command: '' });
  
  const recognitionRef = useRef<any>(null);
  const llamaServiceRef = useRef<LlamaService>(new LlamaService(llamaUrl));
  const executorRef = useRef<ActionExecutor>(new ActionExecutor());

  useEffect(() => {
    llamaServiceRef.current.testConnection().then(setLlamaConnected);
  }, []);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setIsSupported(false);
      return undefined;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = async (event: any) => {
      const spokenCommand = event.results[0][0].transcript;
      console.log('🎤 Voice command:', spokenCommand);
      
      setCommand(spokenCommand);
      setIsListening(false);
      setIsProcessing(true);
      
      try {
        // Send to Llama
        const result = await llamaServiceRef.current.processCommand(spokenCommand);
        console.log('🤖 Llama response:', result);
        
        setIsProcessing(false);
        
        // Check if needs confirmation
        if (needsConfirmation(result)) {
          setConfirmDialog({
            open: true,
            action: result,
            command: spokenCommand
          });
        } else {
          await executeAction(result, spokenCommand);
        }
        
      } catch (err) {
        setIsProcessing(false);
        setError('Failed to process command with AI');
        console.error('❌ Error:', err);
      }
    };

    recognition.onerror = (event: any) => {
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

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  const needsConfirmation = (result: LlamaResponse): boolean => (
    result.intent === 'delete' ||
    result.operation === 'bulk'
  );

  const executeAction = async (result: LlamaResponse, spokenCommand: string) => {
    console.log('⚡ Executing:', result);

    try {
      // NAVIGATE
      if (result.intent === 'navigate' && result.route) {
        navigate(result.route);
        setSuccess(`Navigated to ${result.route}`);
        setShowFeedback(true);
        setTimeout(() => setShowFeedback(false), 3000);
        return;
      }

      // ACTIONS (refresh, back, etc.)
      if (result.intent === 'action' && result.action) {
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
          case 'open_file_picker':
            window.dispatchEvent(new CustomEvent('open-file-upload'));
            setSuccess('Opening file picker...');
            setShowFeedback(true);
            setTimeout(() => setShowFeedback(false), 3000);
            break;
          default:
            break;
        }
        return;
      }

      // DATA OPERATIONS (create, update, delete, search, upload)
      if (['create', 'update', 'delete', 'search', 'upload'].includes(result.intent)) {
        const actionResult = await executorRef.current.execute(result);
        
        const successMsg = getSuccessMessage(result, actionResult);
        setSuccess(successMsg);
        setShowFeedback(true);
        setTimeout(() => setShowFeedback(false), 3000);
        
        // Notify app to refresh data
        window.dispatchEvent(new CustomEvent('data-updated', { 
          detail: { entity: result.entity, data: actionResult }
        }));
        
        if (onCommandExecuted) {
          onCommandExecuted(spokenCommand, actionResult);
        }
        return;
      }

      // UNKNOWN
      if (result.intent === 'unknown') {
        setError('Sorry, I didn\'t understand that command');
      }
    } catch (err: any) {
      console.error('❌ Execution error:', err);
      setError(err.message || 'Failed to execute action');
    }
  };

  const getSuccessMessage = (result: LlamaResponse, actionResult: any): string => {
    switch (result.intent) {
      case 'create':
        return `✅ Created ${result.entity}: "${result.values?.title || actionResult.title}"`;
      case 'update':
        if (result.operation === 'bulk') {
          return `✅ Updated multiple ${result.entity}s`;
        }
        return `✅ Updated ${result.entity} #${result.values?.id}`;
      case 'delete':
        return `✅ Deleted ${result.entity}`;
      case 'search':
        return `🔍 Found ${actionResult?.length || 0} result(s)`;
      case 'upload':
        return `📤 Upload initiated`;
      default:
        return '✅ Action completed';
    }
  };

  const handleConfirm = async () => {
    if (confirmDialog.action) {
      await executeAction(confirmDialog.action, confirmDialog.command);
    }
    setConfirmDialog({ open: false, action: null, command: '' });
  };

  const handleCancel = () => {
    setConfirmDialog({ open: false, action: null, command: '' });
  };

  const toggleListening = () => {
    if (!recognitionRef.current) return;
    
    if (!llamaConnected) {
      setError('AI service not connected. Please start Ollama.');
      return;
    }
    
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setCommand('');
      setError(null);
      setSuccess(null);
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        setError('Failed to start voice recognition');
      }
    }
  };

  if (!isSupported) {
    return null;
  }

  return (
    <>
      <Box sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1200 }}>
        {/* Success Message */}
        <Fade in={showFeedback && !!success}>
          <Chip
            label={success}
            color="success"
            icon={<Iconify icon="solar:check-circle-bold" width={16} />}
            sx={{
              position: 'absolute',
              bottom: 70,
              right: 0,
              maxWidth: 350,
              boxShadow: (theme) => theme.customShadows.z8,
            }}
          />
        </Fade>

        {/* Processing */}
        <Fade in={isProcessing}>
          <Chip
            label="🤖 AI thinking..."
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

        {/* Listening */}
        <Fade in={isListening}>
          <Chip
            label="🎤 Listening..."
            color="error"
            sx={{
              position: 'absolute',
              bottom: 70,
              right: 0,
              boxShadow: (theme) => theme.customShadows.z8,
            }}
          />
        </Fade>

        {/* Mic Button */}
        <Tooltip 
          title={!llamaConnected ? 'AI offline' : isListening ? 'Stop' : 'Speak'}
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
              '&:hover': {
                bgcolor: isListening ? 'error.dark' : 'primary.dark',
                transform: 'scale(1.1)',
              },
              ...(isListening && {
                animation: 'pulse 1.5s infinite',
                '@keyframes pulse': {
                  '0%, 100%': { boxShadow: (theme) => `0 0 0 0 ${alpha(theme.palette.error.main, 0.7)}` },
                  '50%': { boxShadow: (theme) => `0 0 0 10px ${alpha(theme.palette.error.main, 0)}` },
                },
              }),
            }}
          >
            {isProcessing ? (
              <CircularProgress size={28} color="inherit" />
            ) : (
              <Iconify icon="solar:phone-bold" width={28} />
            )}
          </IconButton>
        </Tooltip>
      </Box>

      {/* Confirmation Dialog */}
      <Dialog open={confirmDialog.open} onClose={handleCancel}>
        <DialogTitle>Confirm Action</DialogTitle>
        <DialogContent>
          <Typography gutterBottom>
            You said: <strong>&quot;{confirmDialog.command}&quot;</strong>
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            This will {confirmDialog.action?.intent} {confirmDialog.action?.entity}
          </Typography>
          {confirmDialog.action?.values && (
            <Box component="pre" sx={{ mt: 2, p: 1, bgcolor: 'grey.100', borderRadius: 1, fontSize: '0.75rem', overflow: 'auto' }}>
              {JSON.stringify(confirmDialog.action.values, null, 2)}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancel}>Cancel</Button>
          <Button onClick={handleConfirm} variant="contained">Confirm</Button>
        </DialogActions>
      </Dialog>

      {/* Error Snackbar */}
      <Snackbar open={!!error} autoHideDuration={4000} onClose={() => setError(null)}>
        <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>
      </Snackbar>
    </>
  );
}