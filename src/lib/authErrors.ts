function unwrapFirestoreErrorJson(rawMessage: string): string {
  const trimmed = rawMessage.trim();
  if (!trimmed.startsWith('{')) {
    return rawMessage;
  }

  let parsedMessage = '';
  try {
    const parsed = JSON.parse(trimmed) as {error?: unknown};
    if (typeof parsed.error === 'string') {
      parsedMessage = parsed.error.trim();
    }
  } catch {
    return rawMessage;
  }

  if (!parsedMessage) {
    return rawMessage;
  }

  const lower = parsedMessage.toLowerCase();
  if (lower.includes('insufficient permissions') || lower.includes('permission-denied')) {
    return 'Unable to access or save this record with your current session. Try signing in again.';
  }
  if (lower.includes('quota exceeded')) {
    return 'Daily Firestore quota was reached on this project. Quota resets tomorrow.';
  }
  if (lower.includes('offline')) {
    return 'Could not reach Firestore right now. Check your connection and try again.';
  }

  return parsedMessage;
}

export function formatAuthError(error: unknown): string {
  if (!error || typeof error !== 'object') {
    return 'Authentication failed. Check your details and try again.';
  }

  const code = 'code' in error && typeof error.code === 'string' ? error.code : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Email or password did not match an existing account.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Sign in instead.';
    case 'auth/credential-already-in-use':
      return 'That email already belongs to another account. Sign in to that account instead.';
    case 'auth/weak-password':
      return 'Use a password with at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a moment before trying again.';
    case 'auth/operation-not-allowed':
    case 'auth/admin-restricted-operation':
      return 'This sign-in method is not enabled in the Firebase console yet. Enable Email/Password and Anonymous sign-in under Authentication > Sign-in method.';
    case 'auth/network-request-failed':
      return 'Network request failed. Check your connection and try again.';
    default:
      return error instanceof Error && error.message
        ? unwrapFirestoreErrorJson(error.message)
        : 'Authentication failed. Try again.';
  }
}

export function formatUserFacingError(error: unknown, fallback: string): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as {code: unknown}).code === 'string' &&
    (error as {code: string}).code.startsWith('auth/')
  ) {
    return formatAuthError(error);
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return unwrapFirestoreErrorJson(error.message);
  }

  return fallback;
}

