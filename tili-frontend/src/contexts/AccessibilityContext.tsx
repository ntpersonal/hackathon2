import type { ReactNode } from 'react';

import { useMemo, useState, useEffect, useContext, useCallback, createContext } from 'react';

// ----------------------------------------------------------------------

export type FontSize = 'small' | 'medium' | 'large' | 'extra-large';
export type ContrastMode = 'normal' | 'high' | 'higher';

type AccessibilityContextValue = {
    fontSize: FontSize;
    contrastMode: ContrastMode;
    setFontSize: (size: FontSize) => void;
    setContrastMode: (mode: ContrastMode) => void;
    resetSettings: () => void;
};

// ----------------------------------------------------------------------

const AccessibilityContext = createContext<AccessibilityContextValue | undefined>(undefined);

export const useAccessibility = () => {
    const context = useContext(AccessibilityContext);
    if (!context) {
        throw new Error('useAccessibility must be used within AccessibilityProvider');
    }
    return context;
};

// ----------------------------------------------------------------------

type AccessibilityProviderProps = {
    children: ReactNode;
};

const STORAGE_KEY_FONT_SIZE = 'accessibility-font-size';
const STORAGE_KEY_CONTRAST_MODE = 'accessibility-contrast-mode';

export function AccessibilityProvider({ children }: AccessibilityProviderProps) {
    // Initialize from localStorage or use defaults
    const [fontSize, setFontSizeState] = useState<FontSize>(() => {
        const stored = localStorage.getItem(STORAGE_KEY_FONT_SIZE);
        return (stored as FontSize) || 'medium';
    });

    const [contrastMode, setContrastModeState] = useState<ContrastMode>(() => {
        const stored = localStorage.getItem(STORAGE_KEY_CONTRAST_MODE);
        return (stored as ContrastMode) || 'normal';
    });

    // Persist to localStorage
    useEffect(() => {
        localStorage.setItem(STORAGE_KEY_FONT_SIZE, fontSize);
    }, [fontSize]);

    useEffect(() => {
        localStorage.setItem(STORAGE_KEY_CONTRAST_MODE, contrastMode);
    }, [contrastMode]);

    // Apply font size to root element
    useEffect(() => {
        const root = document.documentElement;
        const fontSizeMap: Record<FontSize, string> = {
            small: '14px',
            medium: '16px',
            large: '18px',
            'extra-large': '20px',
        };
        root.style.fontSize = fontSizeMap[fontSize];
    }, [fontSize]);

    // Apply contrast mode to root element
    useEffect(() => {
        const root = document.documentElement;
        root.setAttribute('data-contrast-mode', contrastMode);
    }, [contrastMode]);

    const setFontSize = useCallback((size: FontSize) => {
        setFontSizeState(size);
    }, []);

    const setContrastMode = useCallback((mode: ContrastMode) => {
        setContrastModeState(mode);
    }, []);

    const resetSettings = useCallback(() => {
        setFontSizeState('medium');
        setContrastModeState('normal');
    }, []);

    const value = useMemo(
        () => ({
            fontSize,
            contrastMode,
            setFontSize,
            setContrastMode,
            resetSettings,
        }),
        [fontSize, contrastMode, setFontSize, setContrastMode, resetSettings]
    );

    return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>;
}
