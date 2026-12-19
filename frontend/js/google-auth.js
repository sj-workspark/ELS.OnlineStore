function setGoogleSignInStatus(message) {
  document.querySelectorAll('[data-google-signin]').forEach((container) => {
    container.textContent = message;
    container.classList.add('text-center', 'text-xs', 'text-slate-400');
  });
}

async function handleGoogleSignIn(response) {
  try {
    setAppLoading(true, 'Signing you in with Google...');
    const registering = !document.getElementById('register-form')?.classList.contains('hidden');
    const role = registering
      ? document.getElementById('reg-role')?.value || 'buyer'
      : 'buyer';
    const result = await fetch(`${window.API_BASE}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: response.credential, role })
    });
    const data = await result.json();

    if (!result.ok || !data.success) {
      showToast(data.message || 'Google sign-in failed', 'error');
      return;
    }

    const rememberMe = Boolean(document.getElementById('remember-login')?.checked);
    persistAuthSession(data.user, data.token, rememberMe);
    await syncGuestCartToAccount();
    enterApp(getPostAuthPage());
  } catch (err) {
    console.error('Google sign-in error:', err);
    showToast('Google sign-in failed. Please try again.', 'error');
  } finally {
    setAppLoading(false);
  }
}

async function initializeGoogleSignIn() {
  const containers = document.querySelectorAll('[data-google-signin]');
  if (!containers.length) return;

  try {
    const configResponse = await fetch(`${window.API_BASE}/auth/google/config`);
    const config = await configResponse.json();
    if (!configResponse.ok || !config.success || !config.clientId) {
      setGoogleSignInStatus(config.message || 'Google sign-in is not configured yet.');
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => {
      if (!window.google?.accounts?.id) {
        setGoogleSignInStatus('Google sign-in could not be loaded.');
        return;
      }

      window.google.accounts.id.initialize({
        client_id: config.clientId,
        callback: handleGoogleSignIn
      });

      containers.forEach((container) => {
        window.google.accounts.id.renderButton(container, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          width: Math.min(Math.max(container.clientWidth, 200), 400)
        });
      });
    };
    script.onerror = () => setGoogleSignInStatus('Google sign-in could not be loaded.');
    document.head.appendChild(script);
  } catch (err) {
    console.error('Google sign-in initialization failed:', err);
    setGoogleSignInStatus('Google sign-in is unavailable. Please try again later.');
  }
}

initializeGoogleSignIn();
