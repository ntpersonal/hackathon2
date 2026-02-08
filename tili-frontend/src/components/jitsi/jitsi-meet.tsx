import { useRef, useState, useEffect } from 'react';

import { Box, Alert, CircularProgress } from '@mui/material';

declare global {
  interface Window {
    JitsiMeetExternalAPI: any;
  }
}

interface JitsiMeetProps {
  roomName: string;
  displayName: string;
  email?: string;
  isModerator?: boolean;
  onMeetingEnd?: () => void;
  onRecordingStatusChanged?: (isRecording: boolean) => void;
}

export function JitsiMeet({
  roomName,
  displayName,
  email,
  isModerator = false,
  onMeetingEnd,
  onRecordingStatusChanged,
}: JitsiMeetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // CRITICAL FIX: Use iframe with URL parameters instead of API
  // This bypasses the lobby issue on public Jitsi server
  const jitsiUrl = `https://meet.jit.si/${roomName}#config.prejoinPageEnabled=false&config.startWithAudioMuted=false&config.startWithVideoMuted=false&userInfo.displayName="${encodeURIComponent(displayName)}"${email ? `&userInfo.email="${encodeURIComponent(email)}"` : ''}`;

  useEffect(() => {
    // Set loading to false after iframe loads
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  const handleIframeLoad = () => {
    setLoading(false);
  };

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ position: 'relative', width: '100%', height: '100%' }}>
      {loading && (
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 1000,
          }}
        >
          <CircularProgress />
        </Box>
      )}
      
      <iframe
        src={jitsiUrl}
        allow="camera; microphone; fullscreen; display-capture; autoplay"
        style={{
          width: '100%',
          height: '100%',
          border: 'none',
        }}
        onLoad={handleIframeLoad}
        title="Jitsi Meeting"
      />
    </Box>
  );
}
