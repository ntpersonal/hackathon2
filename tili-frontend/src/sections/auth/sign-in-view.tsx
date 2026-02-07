import { useState, useCallback } from 'react';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';
import CircularProgress from '@mui/material/CircularProgress';

import { useRouter } from 'src/routes/hooks';

import { useAuth } from 'src/contexts';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

const API_URL = 'http://localhost:5000/api';

export function SignInView() {
  const router = useRouter();
  const { login } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleSignIn = useCallback(async () => {
    setError(null);

    // Validation
    if (!formData.email || !formData.password) {
      setError('Please enter email and password');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      // Use auth context to store token and user
      login(data.data.token, data.data.user);

      // Redirect to dashboard
      router.push('/');
    } catch (err: any) {
      console.error('Login error:', err);
      if (err.message === 'Failed to fetch') {
        setError('Cannot connect to server. Please make sure the backend is running.');
      } else {
        setError(err.message || 'An error occurred during login');
      }
    } finally {
      setLoading(false);
    }
  }, [formData, router, login]);

  const renderForm = (
    <Box
      component="form"
      sx={{
        display: 'flex',
        alignItems: 'flex-end',
        flexDirection: 'column',
      }}
      onSubmit={(e) => {
        e.preventDefault();
        handleSignIn();
      }}
    >
      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3, width: '100%' }}
        >
          {error}
        </Alert>
      )}

      <TextField
        fullWidth
        id="email"
        name="email"
        label="Email address"
        type="email"
        autoComplete="email"
        value={formData.email}
        onChange={handleChange}
        required
        aria-required="true"
        aria-describedby={error ? 'sign-in-error' : undefined}
        sx={{ mb: 3 }}
        slotProps={{
          inputLabel: { shrink: true },
          input: {
            'aria-label': 'Email address',
          },
        }}
      />

      <Link
        href="#"
        variant="body2"
        color="inherit"
        sx={{ mb: 1.5 }}
        aria-label="Forgot your password? Click to reset"
      >
        Forgot password?
      </Link>

      <TextField
        fullWidth
        id="password"
        name="password"
        label="Password"
        autoComplete="current-password"
        value={formData.password}
        onChange={handleChange}
        type={showPassword ? 'text' : 'password'}
        required
        aria-required="true"
        slotProps={{
          inputLabel: { shrink: true },
          input: {
            'aria-label': 'Password',
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  onClick={() => setShowPassword(!showPassword)}
                  edge="end"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  <Iconify icon={showPassword ? 'solar:eye-bold' : 'solar:eye-closed-bold'} />
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
        sx={{ mb: 3 }}
      />

      <Button
        fullWidth
        size="large"
        type="submit"
        color="inherit"
        variant="contained"
        disabled={loading}
        aria-busy={loading}
        aria-describedby={loading ? 'loading-status' : undefined}
        startIcon={loading ? <CircularProgress size={20} color="inherit" aria-hidden="true" /> : null}
      >
        {loading ? 'Signing in...' : 'Sign in'}
      </Button>
      {loading && (
        <span id="loading-status" role="status" aria-live="polite" className="visually-hidden">
          Signing in, please wait...
        </span>
      )}
    </Box>
  );

  return (
    <section aria-labelledby="sign-in-title">
      <Box
        component="header"
        sx={{
          gap: 1.5,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          mb: 5,
        }}
      >
        <Typography variant="h5" component="h1" id="sign-in-title">
          Sign in
        </Typography>
        <Typography
          variant="body2"
          sx={{
            color: 'text.secondary',
          }}
        >
          Don&apos;t have an account?
          <Link
            href="/sign-up"
            variant="subtitle2"
            sx={{ ml: 0.5 }}
            aria-label="Don't have an account? Get started and create one"
          >
            Get started
          </Link>
        </Typography>
      </Box>

      {renderForm}

      <Divider
        sx={{ my: 3, '&::before, &::after': { borderTopStyle: 'dashed' } }}
        role="separator"
        aria-orientation="horizontal"
      >
        <Typography
          variant="overline"
          sx={{ color: 'text.secondary', fontWeight: 'fontWeightMedium' }}
        >
          OR
        </Typography>
      </Divider>

      <Box
        component="nav"
        aria-label="Social login options"
        sx={{
          gap: 1,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <IconButton
          color="inherit"
          aria-label="Sign in with Google"
        >
          <Iconify width={22} icon="socials:google" aria-hidden="true" />
        </IconButton>
        <IconButton
          color="inherit"
          aria-label="Sign in with GitHub"
        >
          <Iconify width={22} icon="socials:github" aria-hidden="true" />
        </IconButton>
        <IconButton
          color="inherit"
          aria-label="Sign in with Twitter"
        >
          <Iconify width={22} icon="socials:twitter" aria-hidden="true" />
        </IconButton>
      </Box>
    </section>
  );
}
