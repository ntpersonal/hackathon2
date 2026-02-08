import { useState } from 'react';
import { Fab, Tooltip, CircularProgress, Menu, MenuItem, ListItemIcon, ListItemText } from '@mui/material';
import { Iconify } from 'src/components/iconify';
import { useAuth } from 'src/contexts';

/**
 * Floating Accessibility Button - Read Page Aloud
 * Appears on every page for visually impaired users
 * Reads all text content from left to right, top to bottom
 * Supports multiple languages including RTL (Arabic, Hebrew)
 */
export function ReadPageButton() {
  const { user } = useAuth();
  const [isReading, setIsReading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentAudio, setCurrentAudio] = useState<HTMLAudioElement | null>(null);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  // Language options
  const languages = [
    { code: 'en', name: 'English', icon: '🇬🇧' },
    { code: 'fr', name: 'Français', icon: '🇫🇷' },
    { code: 'es', name: 'Español', icon: '🇪🇸' },
    { code: 'ar', name: 'العربية', icon: '🇸🇦' },
    { code: 'de', name: 'Deutsch', icon: '🇩🇪' },
  ];

  /**
   * Extract all readable text from the page
   * Reads from left to right (or right to left for RTL), top to bottom
   */
  const extractPageText = (): string => {
    // Get main content area (skip navigation, headers, etc.)
    const mainContent = document.querySelector('main') || document.body;
    
    // Get all visible text elements in DOM order
    const walker = document.createTreeWalker(
      mainContent,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) => {
          // Skip empty text nodes
          if (!node.textContent?.trim()) {
            return NodeFilter.FILTER_REJECT;
          }

          // Check if parent element is visible
          const parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;

          const style = window.getComputedStyle(parent);
          if (
            style.display === 'none' ||
            style.visibility === 'hidden' ||
            style.opacity === '0'
          ) {
            return NodeFilter.FILTER_REJECT;
          }

          // Skip script, style, svg elements
          const tagName = parent.tagName;
          if (['SCRIPT', 'STYLE', 'SVG', 'NOSCRIPT', 'IFRAME'].includes(tagName)) {
            return NodeFilter.FILTER_REJECT;
          }

          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    const textParts: string[] = [];
    let node: Node | null;

    while ((node = walker.nextNode())) {
      const text = node.textContent?.trim();
      if (text && text.length > 0) {
        textParts.push(text);
      }
    }

    // Join with spaces and clean up
    let fullText = textParts.join(' ');
    
    // Clean up multiple spaces
    fullText = fullText.replace(/\s+/g, ' ');
    
    // Add periods for better speech pauses
    fullText = fullText.replace(/([.!?])\s+/g, '$1 ');

    return fullText.trim();
  };

  /**
   * Generate and play audio for page content
   */
  const readPage = async (lang: string = 'en') => {
    try {
      // Close menu
      setAnchorEl(null);

      // Stop current audio if playing
      if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
        setCurrentAudio(null);
        setIsReading(false);
        return;
      }

      setIsGenerating(true);

      // Extract page text
      const pageText = extractPageText();

      if (!pageText || pageText.length === 0) {
        alert('No readable content found on this page.');
        setIsGenerating(false);
        return;
      }

      console.log(`Reading ${pageText.length} characters in ${lang}`);

      // Limit text length (gTTS has 5000 char limit)
      const textToRead = pageText.substring(0, 4500);
      if (pageText.length > 4500) {
        console.warn('Page text truncated to 4500 characters');
      }

      // Get auth token
      const token = localStorage.getItem('token') || localStorage.getItem('accessToken');
      if (!token) {
        alert('Please login to use text-to-speech');
        setIsGenerating(false);
        return;
      }

      // Generate audio
      const response = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          text: textToRead,
          lang: lang
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to generate audio');
      }

      const data = await response.json();
      const audioId = data.data.audio_id;

      // Download audio
      const audioResponse = await fetch(
        `/api/tts/download/${audioId}`,
        {
          headers: { 'Authorization': `Bearer ${token}` }
        }
      );

      if (!audioResponse.ok) {
        throw new Error('Failed to download audio');
      }

      const audioBlob = await audioResponse.blob();
      const audioUrl = URL.createObjectURL(audioBlob);

      // Create and play audio
      const audio = new Audio(audioUrl);
      
      audio.onplay = () => {
        setIsGenerating(false);
        setIsReading(true);
      };

      audio.onended = () => {
        setIsReading(false);
        setCurrentAudio(null);
        URL.revokeObjectURL(audioUrl);
      };

      audio.onerror = () => {
        setIsReading(false);
        setIsGenerating(false);
        setCurrentAudio(null);
        alert('Error playing audio');
      };

      setCurrentAudio(audio);
      await audio.play();

    } catch (error) {
      console.error('Error reading page:', error);
      alert('Failed to read page. Please make sure the TTS service is running.');
      setIsGenerating(false);
      setIsReading(false);
    }
  };

  // Handle menu open
  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    if (isReading) {
      // If reading, stop it
      readPage();
    } else {
      // Otherwise, show language menu
      setAnchorEl(event.currentTarget);
    }
  };

  // Handle menu close
  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  // Handle language selection
  const handleLanguageSelect = (langCode: string) => {
    readPage(langCode);
  };

  // Get button state
  const getButtonState = () => {
    if (isGenerating) {
      return {
        icon: 'eos-icons:loading',
        color: 'warning' as const,
        tooltip: 'Generating audio...'
      };
    }
    if (isReading) {
      return {
        icon: 'mdi:stop',
        color: 'error' as const,
        tooltip: 'Stop reading'
      };
    }
    return {
      icon: 'mdi:volume-high',
      color: 'primary' as const,
      tooltip: 'Read this page aloud (Click for language options)'
    };
  };

  const buttonState = getButtonState();

  return (
    <>
      <Tooltip title={buttonState.tooltip} placement="right">
        <Fab
          color={buttonState.color}
          aria-label="read page aloud"
          onClick={handleMenuOpen}
          disabled={isGenerating}
          sx={{
            position: 'fixed',
            bottom: 24,
            left: 280,
            zIndex: 9999,
            boxShadow: 4,
            '&:hover': {
              boxShadow: 8,
              transform: 'scale(1.05)',
            },
            transition: 'all 0.3s ease',
            '@media (max-width: 1200px)': {
              left: 24,
            }
          }}
        >
          {isGenerating ? (
            <CircularProgress size={24} color="inherit" />
          ) : (
            <Iconify icon={buttonState.icon} width={28} />
          )}
        </Fab>
      </Tooltip>

      {/* Language Selection Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        anchorOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
        PaperProps={{
          sx: {
            boxShadow: 3,
            borderRadius: 2,
            minWidth: 200,
          }
        }}
      >
        {languages.map((lang) => (
          <MenuItem
            key={lang.code}
            onClick={() => handleLanguageSelect(lang.code)}
            sx={{
              py: 1.5,
              '&:hover': {
                backgroundColor: 'action.hover',
              }
            }}
          >
            <ListItemIcon>
              <span style={{ fontSize: 28 }}>{lang.icon}</span>
            </ListItemIcon>
            <ListItemText 
              primary={lang.name}
              primaryTypographyProps={{
                fontWeight: 500,
              }}
            />
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
