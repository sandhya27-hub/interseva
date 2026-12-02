import type {User} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {INITIAL_DOMAINS, INITIAL_QUESTIONS} from '../data/firestoreSeed';
import {db} from './firebase';
import {handleFirestoreError, OperationType} from './firestoreErrors';
import {
  type AssessedLevel,
  type AttemptPayloadInput,
  type DomainSlug,
  type FeedbackDetailPayload,
  type QuestionDifficulty,
  type QuestionOrigin,
  type SelfRatedLevel,
  type UserDomainProfilePayloadInput,
  validateAttemptPayload,
  validateProfilePayload,
  validateQuestionPayload,
  validateUserDomainProfilePayload,
} from './firestoreValidation';

/**
 * Firestore Data Access Layer
 *
 * Collection mapping:
 * - profiles/{userId}: displayName, createdAt
 * - domains/{domainSlug}: name, description, order
 * - userDomainProfiles/{profileId}: userId, domainSlug, selfRatedStatement, selfRatedLevel, assessedLevel, createdAt
 * - questions/{questionId}: domainSlug, difficulty, questionText, topicTags, generatedBy, createdAt
 * - attempts/{attemptId}: userId, questionId, userAnswer, score, feedbackSummary, feedbackDetail, createdAt
 */

export interface UserProfileRecord {
  id: string;
  displayName: string;
  createdAt?: Timestamp;
}

export interface DomainRecord {
  slug: DomainSlug;
  name: string;
  description: string;
  order: number;
}

export interface UserDomainProfileRecord {
  id: string;
  userId: string;
  domainSlug: DomainSlug;
  selfRatedStatement: string;
  selfRatedLevel: SelfRatedLevel;
  assessedLevel: AssessedLevel;
  createdAt?: Timestamp;
}

export interface QuestionRecord {
  id: string;
  domainSlug: DomainSlug;
  difficulty: QuestionDifficulty;
  questionText: string;
  topicTags: string[];
  generatedBy: QuestionOrigin;
  createdAt?: Timestamp;
}

export interface AttemptRecord {
  id: string;
  userId: string;
  questionId: string;
  userAnswer: string;
  score: number;
  feedbackSummary: string;
  feedbackDetail: FeedbackDetailPayload;
  createdAt?: Timestamp;
}

export async function ensureUserProfile(
  user: User,
  preferredDisplayName?: string,
): Promise<UserProfileRecord> {
  const path = `profiles/${user.uid}`;
  const ref = doc(db, 'profiles', user.uid);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const resolvedName = (
    preferredDisplayName ??
    user.displayName ??
    (user.isAnonymous ? 'Guest' : user.email?.split('@')[0] || 'Engineer')
  )
    .trim()
    .slice(0, 80);

  if (!snap.exists()) {
    const payload = {
      displayName: resolvedName || 'Guest',
      createdAt: serverTimestamp(),
    };
    const check = validateProfilePayload(
      {displayName: payload.displayName, createdAt: 'serverTimestamp'},
      user.uid,
      user.uid,
    );
    if (!check.valid) {
      throw new Error(check.reason ?? 'Invalid profile payload.');
    }

    try {
      await setDoc(ref, payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return {id: user.uid, displayName: payload.displayName};
  }

  const existingData = snap.data() as {displayName?: string; createdAt?: Timestamp};
  if (
    preferredDisplayName &&
    preferredDisplayName.trim().length > 0 &&
    preferredDisplayName.trim() !== existingData.displayName
  ) {
    const nextName = preferredDisplayName.trim().slice(0, 80);
    const check = validateProfilePayload(
      {displayName: nextName, createdAt: 'existing'},
      user.uid,
      user.uid,
    );
    if (!check.valid) {
      throw new Error(check.reason ?? 'Invalid displayName.');
    }

    try {
      await updateDoc(ref, {displayName: nextName});
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return {
      id: user.uid,
      displayName: nextName,
      createdAt: existingData.createdAt,
    };
  }

  return {
    id: user.uid,
    displayName: existingData.displayName ?? resolvedName,
    createdAt: existingData.createdAt,
  };
}

let seedPromise: Promise<void> | null = null;

export async function ensureDomainsAndStarterQuestions(): Promise<void> {
  if (seedPromise) {
    return seedPromise;
  }

  seedPromise = (async () => {
    try {
      const existingDomainsSnap = await getDocs(collection(db, 'domains'));
      const existingSlugs = new Set(existingDomainsSnap.docs.map((d) => d.id));

      for (const domain of INITIAL_DOMAINS) {
        if (!existingSlugs.has(domain.slug)) {
          const domainPath = `domains/${domain.slug}`;
          try {
            await setDoc(doc(db, 'domains', domain.slug), {
              name: domain.name,
              description: domain.description,
              order: domain.order,
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.CREATE, domainPath);
          }
        }
      }

      const existingQuestionsSnap = await getDocs(collection(db, 'questions'));
      const existingQuestionIds = new Set(existingQuestionsSnap.docs.map((q) => q.id));

      for (const q of INITIAL_QUESTIONS) {
        if (!existingQuestionIds.has(q.id)) {
          const questionPath = `questions/${q.id}`;
          const validation = validateQuestionPayload({
            domainSlug: q.domainSlug,
            difficulty: q.difficulty,
            questionText: q.questionText,
            topicTags: q.topicTags,
            generatedBy: q.generatedBy,
            createdAt: 'serverTimestamp',
          });
          if (!validation.valid) {
            throw new Error(validation.reason ?? 'Invalid seed question.');
          }

          try {
            await setDoc(doc(db, 'questions', q.id), {
              domainSlug: q.domainSlug,
              difficulty: q.difficulty,
              questionText: q.questionText,
              topicTags: q.topicTags,
              generatedBy: q.generatedBy,
              createdAt: serverTimestamp(),
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.CREATE, questionPath);
          }
        }
      }
    } catch (error) {
      seedPromise = null;
      if (error instanceof Error && error.message.startsWith('{')) {
        throw error;
      }
      handleFirestoreError(error, OperationType.LIST, 'domains');
    }
  })();

  return seedPromise;
}

export async function fetchDomains(): Promise<DomainRecord[]> {
  try {
    const q = query(collection(db, 'domains'), orderBy('order', 'asc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as {name: string; description: string; order: number};
      return {
        slug: d.id as DomainSlug,
        name: data.name,
        description: data.description,
        order: data.order,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'domains');
  }
}

export async function fetchUserDomainProfiles(
  uid: string,
): Promise<UserDomainProfileRecord[]> {
  try {
    const q = query(
      collection(db, 'userDomainProfiles'),
      where('userId', '==', uid),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<UserDomainProfileRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'userDomainProfiles');
  }
}

export async function upsertUserDomainProfile(
  uid: string,
  input: Omit<UserDomainProfilePayloadInput, 'userId'>,
): Promise<UserDomainProfileRecord> {
  await ensureDomainsAndStarterQuestions();

  const docId = `${uid}_${input.domainSlug}`;
  const path = `userDomainProfiles/${docId}`;
  const ref = doc(db, 'userDomainProfiles', docId);

  const check = validateUserDomainProfilePayload(
    {
      userId: uid,
      domainSlug: input.domainSlug,
      selfRatedStatement: input.selfRatedStatement,
      selfRatedLevel: input.selfRatedLevel,
      assessedLevel: input.assessedLevel,
      createdAt: 'serverTimestamp',
    },
    uid,
  );
  if (!check.valid) {
    throw new Error(check.reason ?? 'Invalid domain profile payload.');
  }

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    try {
      await setDoc(ref, {
        userId: uid,
        domainSlug: input.domainSlug,
        selfRatedStatement: input.selfRatedStatement,
        selfRatedLevel: input.selfRatedLevel,
        assessedLevel: input.assessedLevel,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return {
      id: docId,
      userId: uid,
      ...input,
    };
  }

  try {
    await updateDoc(ref, {
      selfRatedStatement: input.selfRatedStatement,
      selfRatedLevel: input.selfRatedLevel,
      assessedLevel: input.assessedLevel,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return {
    id: docId,
    userId: uid,
    ...input,
  };
}

export async function fetchQuestionsForDomain(
  domainSlug: DomainSlug,
): Promise<QuestionRecord[]> {
  try {
    const q = query(
      collection(db, 'questions'),
      where('domainSlug', '==', domainSlug),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<QuestionRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'questions');
  }
}

export async function saveGeneratedQuestion(input: {
  domainSlug: DomainSlug;
  difficulty: QuestionDifficulty;
  questionText: string;
  topicTags: string[];
}): Promise<QuestionRecord> {
  await ensureDomainsAndStarterQuestions();

  const normalizedTags = input.topicTags
    .map((tag) => tag.trim().slice(0, 40))
    .filter((tag) => tag.length > 0)
    .slice(0, 8);

  const payload = {
    domainSlug: input.domainSlug,
    difficulty: input.difficulty,
    questionText: input.questionText.trim().slice(0, 4000),
    topicTags: normalizedTags,
    generatedBy: 'ai' as const,
    createdAt: serverTimestamp(),
  };

  const validation = validateQuestionPayload({
    ...payload,
    createdAt: 'serverTimestamp',
  });
  if (!validation.valid) {
    throw new Error(validation.reason ?? 'Invalid generated question payload.');
  }

  try {
    const docRef = await addDoc(collection(db, 'questions'), payload);
    return {
      id: docRef.id,
      domainSlug: payload.domainSlug,
      difficulty: payload.difficulty,
      questionText: payload.questionText,
      topicTags: payload.topicTags,
      generatedBy: payload.generatedBy,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'questions');
  }
}

export async function fetchUserAttempts(uid: string): Promise<AttemptRecord[]> {
  try {
    const q = query(collection(db, 'attempts'), where('userId', '==', uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AttemptRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'attempts');
  }
}

export async function fetchQuestionsByIds(
  questionIds: readonly string[],
): Promise<Record<string, QuestionRecord>> {
  const uniqueIds = Array.from(
    new Set(questionIds.map((id) => id.trim()).filter((id) => id.length > 0)),
  );
  if (uniqueIds.length === 0) {
    return {};
  }

  const chunkSize = 30;
  const chunks: string[][] = [];
  for (let i = 0; i < uniqueIds.length; i += chunkSize) {
    chunks.push(uniqueIds.slice(i, i + chunkSize));
  }

  try {
    const snapshots = await Promise.all(
      chunks.map((chunk) =>
        getDocs(
          query(collection(db, 'questions'), where(documentId(), 'in', chunk)),
        ),
      ),
    );

    const byId: Record<string, QuestionRecord> = {};
    for (const snap of snapshots) {
      for (const docSnap of snap.docs) {
        byId[docSnap.id] = {
          id: docSnap.id,
          ...(docSnap.data() as Omit<QuestionRecord, 'id'>),
        };
      }
    }
    return byId;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'questions');
  }
}

export async function saveAttempt(
  uid: string,
  input: Omit<AttemptPayloadInput, 'userId'>,
): Promise<string> {
  const payload = {
    userId: uid,
    questionId: input.questionId,
    userAnswer: input.userAnswer,
    score: Math.round(input.score),
    feedbackSummary: input.feedbackSummary,
    feedbackDetail: input.feedbackDetail,
    createdAt: serverTimestamp(),
  };

  const check = validateAttemptPayload(
    {...payload, createdAt: 'serverTimestamp'},
    uid,
  );
  if (!check.valid) {
    throw new Error(check.reason ?? 'Invalid attempt payload.');
  }

  try {
    const docRef = await addDoc(collection(db, 'attempts'), payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'attempts');
  }
}
