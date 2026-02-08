import type { FontSize, ContrastMode } from 'src/contexts';
import type { SelectChangeEvent } from '@mui/material/Select';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Select from '@mui/material/Select';
import { alpha } from '@mui/material/styles';
import MenuItem from '@mui/material/MenuItem';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import InputLabel from '@mui/material/InputLabel';
import FormControl from '@mui/material/FormControl';

import { useAccessibility } from 'src/contexts';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

export function SettingsView() {
    const { fontSize, contrastMode, setFontSize, setContrastMode, resetSettings } =
        useAccessibility();

    const [localFontSize, setLocalFontSize] = useState<FontSize>(fontSize);
    const [localContrastMode, setLocalContrastMode] = useState<ContrastMode>(contrastMode);

    const hasChanges = localFontSize !== fontSize || localContrastMode !== contrastMode;

    const handleFontSizeChange = (event: SelectChangeEvent<FontSize>) => {
        setLocalFontSize(event.target.value as FontSize);
    };

    const handleContrastModeChange = (event: SelectChangeEvent<ContrastMode>) => {
        setLocalContrastMode(event.target.value as ContrastMode);
    };

    const handleSave = () => {
        setFontSize(localFontSize);
        setContrastMode(localContrastMode);
    };

    const handleReset = () => {
        resetSettings();
        setLocalFontSize('medium');
        setLocalContrastMode('normal');
    };

    const handleCancel = () => {
        setLocalFontSize(fontSize);
        setLocalContrastMode(contrastMode);
    };

    return (
        <Container maxWidth="lg">
            <Stack spacing={3}>
                {/* Header */}
                <Stack direction="row" alignItems="center" spacing={2}>
                    <Box
                        sx={{
                            width: 48,
                            height: 48,
                            display: 'flex',
                            borderRadius: 1.5,
                            alignItems: 'center',
                            justifyContent: 'center',
                            bgcolor: (theme) => alpha(theme.palette.primary.main, 0.08),
                        }}
                    >
                        <Iconify icon="solar:settings-bold-duotone" width={28} />
                    </Box>
                    <div>
                        <Typography variant="h4">Accessibility Settings</Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                            Customize your viewing experience for better accessibility
                        </Typography>
                    </div>
                </Stack>

                {/* Font Size Settings */}
                <Card sx={{ p: 3 }}>
                    <Stack spacing={3}>
                        <Stack direction="row" alignItems="center" spacing={2}>
                            <Box
                                sx={{
                                    width: 40,
                                    height: 40,
                                    display: 'flex',
                                    borderRadius: 1,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    bgcolor: (theme) => alpha(theme.palette.info.main, 0.08),
                                }}
                            >
                                <Iconify icon="solar:text-bold-duotone" width={24} sx={{ color: 'info.main' }} />
                            </Box>
                            <div>
                                <Typography variant="h6">Font Size</Typography>
                                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                                    Adjust the text size throughout the application
                                </Typography>
                            </div>
                        </Stack>

                        <FormControl fullWidth>
                            <InputLabel id="font-size-label">Font Size</InputLabel>
                            <Select
                                labelId="font-size-label"
                                id="font-size-select"
                                value={localFontSize}
                                label="Font Size"
                                onChange={handleFontSizeChange}
                            >
                                <MenuItem value="small">
                                    <Stack direction="row" alignItems="center" spacing={1}>
                                        <Typography sx={{ fontSize: '14px' }}>Small (14px)</Typography>
                                    </Stack>
                                </MenuItem>
                                <MenuItem value="medium">
                                    <Stack direction="row" alignItems="center" spacing={1}>
                                        <Typography sx={{ fontSize: '16px' }}>Medium (16px) - Default</Typography>
                                    </Stack>
                                </MenuItem>
                                <MenuItem value="large">
                                    <Stack direction="row" alignItems="center" spacing={1}>
                                        <Typography sx={{ fontSize: '18px' }}>Large (18px)</Typography>
                                    </Stack>
                                </MenuItem>
                                <MenuItem value="extra-large">
                                    <Stack direction="row" alignItems="center" spacing={1}>
                                        <Typography sx={{ fontSize: '20px' }}>Extra Large (20px)</Typography>
                                    </Stack>
                                </MenuItem>
                            </Select>
                        </FormControl>

                        {/* Preview Text */}
                        <Box
                            sx={{
                                p: 2,
                                borderRadius: 1,
                                bgcolor: (theme) => alpha(theme.palette.grey[500], 0.04),
                                border: (theme) => `1px dashed ${alpha(theme.palette.grey[500], 0.2)}`,
                            }}
                        >
                            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
                                Preview:
                            </Typography>
                            <Typography
                                sx={{
                                    fontSize:
                                        localFontSize === 'small'
                                            ? '14px'
                                            : localFontSize === 'large'
                                                ? '18px'
                                                : localFontSize === 'extra-large'
                                                    ? '20px'
                                                    : '16px',
                                }}
                            >
                                The quick brown fox jumps over the lazy dog. This is how your text will appear
                                with the selected font size.
                            </Typography>
                        </Box>
                    </Stack>
                </Card>

                {/* Contrast Mode Settings */}
                <Card sx={{ p: 3 }}>
                    <Stack spacing={3}>
                        <Stack direction="row" alignItems="center" spacing={2}>
                            <Box
                                sx={{
                                    width: 40,
                                    height: 40,
                                    display: 'flex',
                                    borderRadius: 1,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    bgcolor: (theme) => alpha(theme.palette.warning.main, 0.08),
                                }}
                            >
                                <Iconify
                                    icon="solar:contrast-bold-duotone"
                                    width={24}
                                    sx={{ color: 'warning.main' }}
                                />
                            </Box>
                            <div>
                                <Typography variant="h6">Contrast Mode</Typography>
                                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                                    Enhance visual contrast for better readability
                                </Typography>
                            </div>
                        </Stack>

                        <FormControl fullWidth>
                            <InputLabel id="contrast-mode-label">Contrast Mode</InputLabel>
                            <Select
                                labelId="contrast-mode-label"
                                id="contrast-mode-select"
                                value={localContrastMode}
                                label="Contrast Mode"
                                onChange={handleContrastModeChange}
                            >
                                <MenuItem value="normal">
                                    <Stack spacing={0.5}>
                                        <Typography>Normal - Default</Typography>
                                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                            Standard contrast for most users
                                        </Typography>
                                    </Stack>
                                </MenuItem>
                                <MenuItem value="high">
                                    <Stack spacing={0.5}>
                                        <Typography>High Contrast</Typography>
                                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                            Enhanced contrast for improved visibility
                                        </Typography>
                                    </Stack>
                                </MenuItem>
                                <MenuItem value="higher">
                                    <Stack spacing={0.5}>
                                        <Typography>Higher Contrast</Typography>
                                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                            Maximum contrast for users with low vision
                                        </Typography>
                                    </Stack>
                                </MenuItem>
                            </Select>
                        </FormControl>

                        {/* Info Box */}
                        <Box
                            sx={{
                                p: 2,
                                borderRadius: 1,
                                bgcolor: (theme) => alpha(theme.palette.info.main, 0.08),
                                border: (theme) => `1px solid ${alpha(theme.palette.info.main, 0.24)}`,
                            }}
                        >
                            <Stack direction="row" spacing={1.5}>
                                <Iconify
                                    icon="solar:info-circle-bold"
                                    width={20}
                                    sx={{ color: 'info.main', mt: 0.25 }}
                                />
                                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                                    High contrast modes enhance the visual difference between text and backgrounds,
                                    making content easier to read for users with visual impairments or in bright
                                    lighting conditions.
                                </Typography>
                            </Stack>
                        </Box>
                    </Stack>
                </Card>

                {/* Action Buttons */}
                <Stack direction="row" spacing={2} justifyContent="flex-end">
                    <Button
                        variant="outlined"
                        color="inherit"
                        onClick={handleReset}
                        startIcon={<Iconify icon="solar:restart-bold" />}
                    >
                        Reset to Default
                    </Button>
                    {hasChanges && (
                        <Button variant="outlined" color="inherit" onClick={handleCancel}>
                            Cancel
                        </Button>
                    )}
                    <Button
                        variant="contained"
                        color="primary"
                        onClick={handleSave}
                        disabled={!hasChanges}
                        startIcon={<Iconify icon="solar:check-circle-bold" />}
                    >
                        Save Changes
                    </Button>
                </Stack>

                {/* Additional Info */}
                <Card
                    sx={{
                        p: 2,
                        bgcolor: (theme) => alpha(theme.palette.success.main, 0.08),
                        border: (theme) => `1px solid ${alpha(theme.palette.success.main, 0.24)}`,
                    }}
                >
                    <Stack direction="row" spacing={1.5} alignItems="flex-start">
                        <Iconify
                            icon="solar:shield-check-bold"
                            width={24}
                            sx={{ color: 'success.main', mt: 0.25 }}
                        />
                        <div>
                            <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
                                Your preferences are saved locally
                            </Typography>
                            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                                These settings are stored in your browser and will persist across sessions. They
                                won't affect other users or devices.
                            </Typography>
                        </div>
                    </Stack>
                </Card>
            </Stack>
        </Container>
    );
}
