import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  linkWithCredential,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {auth} from '../lib/firebase';
import {
  ensureDomainsAndStarterQuestions,
  ensureUserProfile,
  fetchUserDomainProfiles,
  type UserDomainProfileRecord,
  type UserProfileRecord,
} from '../lib/firestoreService';

export interface AuthContextValue {
  user: User | null;
  profile: UserProfileRecord | null;
  domainProfiles: UserDomainProfileRecord[];
  authReady: boolean;
  isGuest: boolean;
  domainsSynced: boolean;
  syncError: string | null;
  signInWithEmail: (
    email: string,
    password: string,
  ) => Promise<{hasDomainProfiles: boolean}>;
  signUpWithEmail: (
    displayName: string,
    email: string,
    password: string,
  ) => Promise<{upgradedGuest: boolean; hasDomainProfiles: boolean}>;
  continueAsGuest: () => Promise<{uid: string; hasDomainProfiles: boolean}>;
  refreshDomainProfiles: () => Promise<UserDomainProfileRecord[]>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({children}: {children: ReactNode}) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [domainProfiles, setDomainProfiles] = useState<UserDomainProfileRecord[]>([]);
  const [authReady, setAuthReady] = useState(false);
  const [domainsSynced, setDomainsSynced] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  async function syncSignedInUser(targetUser: User): Promise<UserDomainProfileRecord[]> {
    const loadedProfile = await ensureUserProfile(targetUser);
    setProfile(loadedProfile);
    await ensureDomainsAndStarterQuestions();
    setDomainsSynced(true);
    const profiles = await fetchUserDomainProfiles(targetUser.uid);
    setDomainProfiles(profiles);
    return profiles;
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setSyncError(null);

      if (!nextUser) {
        setProfile(null);
        setDomainProfiles([]);
        setDomainsSynced(false);
        setAuthReady(true);
        return;
      }

      try {
        await syncSignedInUser(nextUser);
      } catch (error) {
        setSyncError(
          error instanceof Error
            ? error.message
            : 'Unable to sync account data with Firestore.',
        );
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  async function refreshDomainProfiles(): Promise<UserDomainProfileRecord[]> {
    const current = auth.currentUser;
    if (!current) {
      setDomainProfiles([]);
      return [];
    }
    const profiles = await fetchUserDomainProfiles(current.uid);
    setDomainProfiles(profiles);
    return profiles;
  }

  async function signInWithEmail(
    email: string,
    password: string,
  ): Promise<{hasDomainProfiles: boolean}> {
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    const profiles = await syncSignedInUser(credential.user);
    return {hasDomainProfiles: profiles.length > 0};
  }

  async function signUpWithEmail(
    displayName: string,
    email: string,
    password: string,
  ): Promise<{upgradedGuest: boolean; hasDomainProfiles: boolean}> {
    const trimmedName = displayName.trim();
    const trimmedEmail = email.trim();
    const currentUser = auth.currentUser;

    if (currentUser && currentUser.isAnonymous) {
      const credential = EmailAuthProvider.credential(trimmedEmail, password);
      const linked = await linkWithCredential(currentUser, credential);
      await updateProfile(linked.user, {displayName: trimmedName});
      await linked.user.reload();
      setUser(auth.currentUser);
      const updatedProfile = await ensureUserProfile(linked.user, trimmedName);
      setProfile(updatedProfile);
      await ensureDomainsAndStarterQuestions();
      setDomainsSynced(true);
      const profiles = await fetchUserDomainProfiles(linked.user.uid);
      setDomainProfiles(profiles);
      return {upgradedGuest: true, hasDomainProfiles: profiles.length > 0};
    }

    const created = await createUserWithEmailAndPassword(
      auth,
      trimmedEmail,
      password,
    );
    await updateProfile(created.user, {displayName: trimmedName});
    await created.user.reload();
    setUser(auth.currentUser);
    const createdProfile = await ensureUserProfile(created.user, trimmedName);
    setProfile(createdProfile);
    await ensureDomainsAndStarterQuestions();
    setDomainsSynced(true);
    const profiles = await fetchUserDomainProfiles(created.user.uid);
    setDomainProfiles(profiles);
    return {upgradedGuest: false, hasDomainProfiles: profiles.length > 0};
  }

  async function continueAsGuest(): Promise<{uid: string; hasDomainProfiles: boolean}> {
    if (auth.currentUser && auth.currentUser.isAnonymous) {
      const profiles = await fetchUserDomainProfiles(auth.currentUser.uid);
      setDomainProfiles(profiles);
      return {uid: auth.currentUser.uid, hasDomainProfiles: profiles.length > 0};
    }
    const guestCred = await signInAnonymously(auth);
    const guestProfile = await ensureUserProfile(guestCred.user, 'Guest');
    setProfile(guestProfile);
    await ensureDomainsAndStarterQuestions();
    setDomainsSynced(true);
    const profiles = await fetchUserDomainProfiles(guestCred.user.uid);
    setDomainProfiles(profiles);
    return {uid: guestCred.user.uid, hasDomainProfiles: profiles.length > 0};
  }

  async function signOutUser(): Promise<void> {
    await signOut(auth);
    setProfile(null);
    setDomainProfiles([]);
    setDomainsSynced(false);
  }

  const value: AuthContextValue = {
    user,
    profile,
    domainProfiles,
    authReady,
    isGuest: Boolean(user?.isAnonymous),
    domainsSynced,
    syncError,
    signInWithEmail,
    signUpWithEmail,
    continueAsGuest,
    refreshDomainProfiles,
    signOutUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
