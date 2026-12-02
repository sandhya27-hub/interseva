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
        ? error.message
        : 'Authentication failed. Try again.';
  }
}
