import type { ChangeEvent } from 'react';

import { useRef, useState } from 'react';

import Box from '@mui/material/Box';
import Avatar from '@mui/material/Avatar';
import Dialog from '@mui/material/Dialog';
import Button from '@mui/material/Button';
import { alpha } from '@mui/material/styles';
import IconButton from '@mui/material/IconButton';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import CircularProgress from '@mui/material/CircularProgress';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

type ProfilePictureUploadProps = {
    currentPicture?: string;
    displayName: string;
    userInitials: string;
    onUploadSuccess: (imageUrl: string) => void;
    onUploadError: (error: string) => void;
};

export function ProfilePictureUpload({
    currentPicture,
    displayName,
    userInitials,
    onUploadSuccess,
    onUploadError,
}: ProfilePictureUploadProps) {
    const [open, setOpen] = useState(false);
    const [preview, setPreview] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleOpen = () => setOpen(true);
    const handleClose = () => {
        if (!isUploading) {
            setOpen(false);
            setPreview(null);
            setSelectedFile(null);
        }
    };

    const handleFileSelect = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // Validate file type
        if (!file.type.startsWith('image/')) {
            onUploadError('Please select an image file');
            return;
        }

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            onUploadError('Image size should be less than 5MB');
            return;
        }

        setSelectedFile(file);

        // Create preview
        const reader = new FileReader();
        reader.onloadend = () => {
            setPreview(reader.result as string);
        };
        reader.readAsDataURL(file);
    };

    const handleUpload = async () => {
        if (!selectedFile) return;

        setIsUploading(true);

        try {
            // Convert image to base64
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64String = reader.result as string;
                onUploadSuccess(base64String);
                handleClose();
                setIsUploading(false);
            };
            reader.onerror = () => {
                onUploadError('Failed to read image file');
                setIsUploading(false);
            };
            reader.readAsDataURL(selectedFile);
        } catch (error) {
            console.error('Upload error:', error);
            onUploadError('Failed to upload image');
            setIsUploading(false);
        }
    };

    const handleRemove = () => {
        onUploadSuccess('');
        handleClose();
    };

    return (
        <>
            <Box sx={{ position: 'relative', display: 'inline-block' }}>
                <Avatar
                    src={currentPicture}
                    alt={displayName}
                    sx={{
                        width: 120,
                        height: 120,
                        fontSize: '2.5rem',
                        bgcolor: 'primary.main',
                    }}
                >
                    {userInitials}
                </Avatar>
                <IconButton
                    onClick={handleOpen}
                    sx={{
                        position: 'absolute',
                        bottom: 0,
                        right: 0,
                        bgcolor: 'background.paper',
                        boxShadow: 2,
                        '&:hover': {
                            bgcolor: 'primary.main',
                            color: 'primary.contrastText',
                        },
                    }}
                    size="small"
                >
                    <Iconify icon="solar:camera-bold" width={18} />
                </IconButton>
            </Box>

            <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
                <DialogTitle>Update Profile Picture</DialogTitle>
                <DialogContent>
                    <Box sx={{ textAlign: 'center', py: 3 }}>
                        <Avatar
                            src={preview || currentPicture}
                            alt={displayName}
                            sx={{
                                width: 200,
                                height: 200,
                                fontSize: '4rem',
                                bgcolor: 'primary.main',
                                mx: 'auto',
                                mb: 3,
                            }}
                        >
                            {userInitials}
                        </Avatar>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleFileSelect}
                            style={{ display: 'none' }}
                        />

                        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
                            <Button
                                variant="outlined"
                                startIcon={<Iconify icon="solar:camera-bold" />}
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isUploading}
                            >
                                Choose Image
                            </Button>

                            {currentPicture && (
                                <Button
                                    variant="outlined"
                                    color="error"
                                    startIcon={<Iconify icon="solar:trash-bin-trash-bold" />}
                                    onClick={handleRemove}
                                    disabled={isUploading}
                                >
                                    Remove
                                </Button>
                            )}
                        </Box>

                        <Box
                            sx={{
                                mt: 3,
                                p: 2,
                                borderRadius: 1,
                                bgcolor: (theme) => alpha(theme.palette.info.main, 0.08),
                                border: (theme) => `1px solid ${alpha(theme.palette.info.main, 0.24)}`,
                            }}
                        >
                            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                                <Iconify
                                    icon="solar:info-circle-bold"
                                    width={20}
                                    sx={{ color: 'info.main', mt: 0.25 }}
                                />
                                <Box sx={{ textAlign: 'left', fontSize: '0.875rem', color: 'text.secondary' }}>
                                    <div>• Supported formats: JPG, PNG, GIF</div>
                                    <div>• Maximum file size: 5MB</div>
                                    <div>• Recommended: Square image (1:1 ratio)</div>
                                </Box>
                            </Box>
                        </Box>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleClose} disabled={isUploading}>
                        Cancel
                    </Button>
                    <Button
                        onClick={handleUpload}
                        variant="contained"
                        disabled={!selectedFile || isUploading}
                        startIcon={isUploading ? <CircularProgress size={16} color="inherit" /> : null}
                    >
                        {isUploading ? 'Uploading...' : 'Upload'}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
