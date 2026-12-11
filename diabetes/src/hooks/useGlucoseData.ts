import { useCallback, useEffect, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DEFAULT_TARGETS,
  GLUCOSE_CONSTRAINTS,
  type GlucoseContext,
  type GlucoseLog,
  type UserTargetSettings,
  parseLocalDateTimeMs,
} from '../types/glucose';

export interface GlucoseLogInput {
  value: number;
  context: GlucoseContext;
  measuredDate: string;
  measuredTime: string;
  note: string;
}

function sanitizeGlucoseInput(input: GlucoseLogInput) {
  const numericValue = Math.round(Number(input.value));
  if (
    !Number.isFinite(numericValue) ||
    numericValue < GLUCOSE_CONSTRAINTS.MIN_VALUE ||
    numericValue > GLUCOSE_CONSTRAINTS.MAX_VALUE
  ) {
    throw new Error(
      `혈당 수치는 ${GLUCOSE_CONSTRAINTS.MIN_VALUE}~${GLUCOSE_CONSTRAINTS.MAX_VALUE} mg/dL 범위여야 합니다.`
    );
  }
  if (!GLUCOSE_CONSTRAINTS.DATE_PATTERN.test(input.measuredDate)) {
    throw new Error('날짜 형식이 올바르지 않습니다 (YYYY-MM-DD).');
  }
  if (!GLUCOSE_CONSTRAINTS.TIME_PATTERN.test(input.measuredTime)) {
    throw new Error('시간 형식이 올바르지 않습니다 (HH:MM).');
  }

  const note = input.note.trim().slice(0, GLUCOSE_CONSTRAINTS.NOTE_MAX_LENGTH);
  const measuredAtMs = Math.trunc(parseLocalDateTimeMs(input.measuredDate, input.measuredTime));

  return {
    value: numericValue,
    context: input.context,
    measuredDate: input.measuredDate,
    measuredTime: input.measuredTime,
    measuredAtMs: measuredAtMs > 0 ? measuredAtMs : Date.now(),
    note,
  };
}

export function useGlucoseData(uid: string | null, authReady: boolean) {
  const [logs, setLogs] = useState<GlucoseLog[]>([]);
  const [targets, setTargets] = useState<Omit<UserTargetSettings, 'userId'>>(DEFAULT_TARGETS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const profileExistsRef = useRef(false);

  const ensureUserProfile = useCallback(async (userId: string) => {
    if (profileExistsRef.current) return;
    const userPath = `users/${userId}`;
    const userRef = doc(db, 'users', userId);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        profileExistsRef.current = true;
        const data = snap.data();
        setTargets({
          fastingMin: Number(data.fastingMin ?? DEFAULT_TARGETS.fastingMin),
          fastingMax: Number(data.fastingMax ?? DEFAULT_TARGETS.fastingMax),
          postMealMax: Number(data.postMealMax ?? DEFAULT_TARGETS.postMealMax),
          dailyGoalCount: Math.trunc(Number(data.dailyGoalCount ?? DEFAULT_TARGETS.dailyGoalCount)),
        });
      } else {
        await setDoc(userRef, {
          userId,
          fastingMin: DEFAULT_TARGETS.fastingMin,
          fastingMax: DEFAULT_TARGETS.fastingMax,
          postMealMax: DEFAULT_TARGETS.postMealMax,
          dailyGoalCount: DEFAULT_TARGETS.dailyGoalCount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        profileExistsRef.current = true;
        setTargets(DEFAULT_TARGETS);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!uid) {
      setLogs([]);
      setTargets(DEFAULT_TARGETS);
      profileExistsRef.current = false;
      setLoading(false);
      return;
    }

    setLoading(true);
    setDataError(null);
    let cancelled = false;

    void ensureUserProfile(uid).catch((err) => {
      if (!cancelled) {
        setDataError(err instanceof Error ? err.message : '프로필 정보를 불러오지 못했습니다.');
      }
    });

    const userDocRef = doc(db, 'users', uid);
    const unsubProfile = onSnapshot(
      userDocRef,
      (snap) => {
        if (snap.exists()) {
          profileExistsRef.current = true;
          const data = snap.data();
          setTargets({
            fastingMin: Number(data.fastingMin ?? DEFAULT_TARGETS.fastingMin),
            fastingMax: Number(data.fastingMax ?? DEFAULT_TARGETS.fastingMax),
            postMealMax: Number(data.postMealMax ?? DEFAULT_TARGETS.postMealMax),
            dailyGoalCount: Math.trunc(Number(data.dailyGoalCount ?? DEFAULT_TARGETS.dailyGoalCount)),
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      }
    );

    const logsPath = `users/${uid}/glucoseLogs`;
    const logsQuery = query(
      collection(db, 'users', uid, 'glucoseLogs'),
      where('userId', '==', uid),
      limit(500)
    );

    const unsubLogs = onSnapshot(
      logsQuery,
      (snapshot) => {
        const nextLogs: GlucoseLog[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            userId: String(data.userId),
            value: Number(data.value),
            context: data.context as GlucoseContext,
            measuredDate: String(data.measuredDate),
            measuredTime: String(data.measuredTime),
            measuredAtMs: Number(data.measuredAtMs),
            note: String(data.note ?? ''),
          };
        });
        nextLogs.sort((a, b) => b.measuredAtMs - a.measuredAtMs);
        setLogs(nextLogs);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.LIST, logsPath);
      }
    );

    return () => {
      cancelled = true;
      unsubProfile();
      unsubLogs();
    };
  }, [authReady, uid, ensureUserProfile]);

  const addLog = useCallback(
    async (input: GlucoseLogInput) => {
      if (!uid) throw new Error('로그인이 필요합니다.');
      setSaving(true);
      try {
        await ensureUserProfile(uid);
        const sanitized = sanitizeGlucoseInput(input);
        const newDocRef = doc(collection(db, 'users', uid, 'glucoseLogs'));
        await setDoc(newDocRef, {
          userId: uid,
          ...sanitized,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        if (error instanceof Error && error.message.includes('혈당 수치는')) {
          throw error;
        }
        handleFirestoreError(error, OperationType.CREATE, `users/${uid}/glucoseLogs`);
      } finally {
        setSaving(false);
      }
    },
    [uid, ensureUserProfile]
  );

  const updateLog = useCallback(
    async (logId: string, input: GlucoseLogInput) => {
      if (!uid) throw new Error('로그인이 필요합니다.');
      setSaving(true);
      const docPath = `users/${uid}/glucoseLogs/${logId}`;
      try {
        await ensureUserProfile(uid);
        const sanitized = sanitizeGlucoseInput(input);
        await updateDoc(doc(db, 'users', uid, 'glucoseLogs', logId), {
          ...sanitized,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        if (error instanceof Error && error.message.includes('혈당 수치는')) {
          throw error;
        }
        handleFirestoreError(error, OperationType.UPDATE, docPath);
      } finally {
        setSaving(false);
      }
    },
    [uid, ensureUserProfile]
  );

  const deleteLog = useCallback(
    async (logId: string) => {
      if (!uid) throw new Error('로그인이 필요합니다.');
      setSaving(true);
      const docPath = `users/${uid}/glucoseLogs/${logId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'glucoseLogs', logId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, docPath);
      } finally {
        setSaving(false);
      }
    },
    [uid]
  );

  const updateTargets = useCallback(
    async (nextTargets: Omit<UserTargetSettings, 'userId'>) => {
      if (!uid) throw new Error('로그인이 필요합니다.');
      const fastingMin = Math.round(
        Math.min(
          GLUCOSE_CONSTRAINTS.FASTING_MIN_UPPER,
          Math.max(GLUCOSE_CONSTRAINTS.FASTING_MIN_LOWER, nextTargets.fastingMin)
        )
      );
      const fastingMax = Math.round(
        Math.min(
          GLUCOSE_CONSTRAINTS.FASTING_MAX_UPPER,
          Math.max(Math.max(GLUCOSE_CONSTRAINTS.FASTING_MAX_LOWER, fastingMin + 10), nextTargets.fastingMax)
        )
      );
      const postMealMax = Math.round(
        Math.min(
          GLUCOSE_CONSTRAINTS.POST_MEAL_MAX_UPPER,
          Math.max(GLUCOSE_CONSTRAINTS.POST_MEAL_MAX_LOWER, nextTargets.postMealMax)
        )
      );
      const dailyGoalCount = Math.trunc(
        Math.min(
          GLUCOSE_CONSTRAINTS.DAILY_GOAL_MAX,
          Math.max(GLUCOSE_CONSTRAINTS.DAILY_GOAL_MIN, nextTargets.dailyGoalCount)
        )
      );

      setSaving(true);
      const userPath = `users/${uid}`;
      try {
        await ensureUserProfile(uid);
        await updateDoc(doc(db, 'users', uid), {
          fastingMin,
          fastingMax,
          postMealMax,
          dailyGoalCount,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      } finally {
        setSaving(false);
      }
    },
    [uid, ensureUserProfile]
  );

  return {
    logs,
    targets,
    loading,
    saving,
    dataError,
    addLog,
    updateLog,
    deleteLog,
    updateTargets,
  };
}
