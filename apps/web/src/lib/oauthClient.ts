interface GoogleCredentialResponse {
  credential?: string;
}

interface AppleSignInResponse {
  authorization?: { id_token?: string };
  user?: {
    email?: string;
    name?: { firstName?: string; lastName?: string };
  };
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: {
            client_id: string;
            callback: (res: GoogleCredentialResponse) => void;
          }) => void;
          prompt: (cb?: (notification: { isNotDisplayed?: () => boolean; isSkippedMoment?: () => boolean }) => void) => void;
          renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
        };
      };
    };
    AppleID?: {
      auth: {
        init: (cfg: {
          clientId: string;
          scope: string;
          redirectURI: string;
          usePopup: boolean;
        }) => void;
        signIn: () => Promise<AppleSignInResponse>;
      };
    };
  }
}

function loadScriptOnce(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === '1') {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error(`Falha ao carregar ${src}`)), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.defer = true;
    script.addEventListener('load', () => {
      script.dataset.loaded = '1';
      resolve();
    });
    script.addEventListener('error', () => reject(new Error(`Falha ao carregar ${src}`)));
    document.head.appendChild(script);
  });
}

export async function requestGoogleIdToken(clientId: string): Promise<string> {
  await loadScriptOnce('https://accounts.google.com/gsi/client');
  if (!window.google?.accounts?.id) {
    throw new Error('Google Identity Services indisponível neste navegador.');
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    window.google!.accounts.id.initialize({
      client_id: clientId,
      callback: (res) => {
        if (settled) return;
        if (res.credential) {
          settled = true;
          resolve(res.credential);
        } else {
          settled = true;
          reject(new Error('Google não retornou o token de identidade.'));
        }
      },
    });

    window.google!.accounts.id.prompt((notification) => {
      if (settled) return;
      if (notification.isNotDisplayed?.() || notification.isSkippedMoment?.()) {
        settled = true;
        reject(new Error('Janela do Google bloqueada ou cancelada pelo navegador.'));
      }
    });
  });
}

export async function requestAppleIdToken(clientId: string): Promise<{
  idToken: string;
  name?: string;
  email?: string;
}> {
  await loadScriptOnce(
    'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js',
  );
  if (!window.AppleID?.auth) {
    throw new Error('Apple Sign In indisponível neste navegador.');
  }

  window.AppleID.auth.init({
    clientId,
    scope: 'name email',
    redirectURI: window.location.origin,
    usePopup: true,
  });

  const response = await window.AppleID.auth.signIn();
  const idToken = response.authorization?.id_token;
  if (!idToken) {
    throw new Error('A Apple não retornou o token de identidade.');
  }

  const fullName = [response.user?.name?.firstName, response.user?.name?.lastName]
    .filter(Boolean)
    .join(' ')
    .trim();

  return {
    idToken,
    name: fullName || undefined,
    email: response.user?.email || undefined,
  };
}
