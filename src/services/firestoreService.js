import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  onSnapshot,
  runTransaction,
  writeBatch,
  serverTimestamp,
  query,
  where,
  or,
  orderBy,
  limit,
  startAfter,
  documentId,
} from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import { db, functions } from '../firebase/config'
import { COLLECTIONS, CLOUD_FUNCTIONS, isValidKluEmail } from './firestoreSchema'
import { INITIAL_PROBLEM_STATEMENTS, PORTAL_CONFIG } from '../data/mockData'

/**
 * Subscribe to real-time updates on a Firestore collection.
 */
export function subscribeCollection(collectionName, onData, onError) {
  const ref = collection(db, collectionName)
  return onSnapshot(
    query(ref),
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id, // Internal Firestore auto-generated ID (hidden from users)
        ...d.data(),
      }))
      onData(items)
    },
    (err) => {
      if (onError) onError(err)
    }
  )
}

const MAX_AUDIT_LOGS = 5

/**
 * Subscribe to the latest 5 Admin Selection Audit Log records in real time,
 * ordered by Firebase server timestamp (`createdAt`), newest first.
 */
export function subscribeAuditLogs(onData, onError) {
  const ref = collection(db, COLLECTIONS.AUDIT_LOGS)
  const q = query(ref, orderBy('createdAt', 'desc'), limit(MAX_AUDIT_LOGS))
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
        _hasPendingWrites: d.metadata.hasPendingWrites,
      }))
      onData(items)
    },
    (err) => {
      if (onError) onError(err)
    }
  )
}

/**
 * Fallback pruning helper used only when Cloud Functions are unavailable.
 * Keeps the newest 5 audit log records by server timestamp and deletes older ones.
 */
async function pruneAuditLogsClientFallback() {
  const snap = await getDocs(
    query(collection(db, COLLECTIONS.AUDIT_LOGS), orderBy('createdAt', 'desc'))
  )
  if (snap.size <= MAX_AUDIT_LOGS) return

  const excessDocs = snap.docs.slice(MAX_AUDIT_LOGS)
  const CHUNK_SIZE = 450
  for (let i = 0; i < excessDocs.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db)
    for (const d of excessDocs.slice(i, i + CHUNK_SIZE)) {
      batch.delete(d.ref)
    }
    await batch.commit()
  }
}

/**
 * Subscribe to problemStatements:
 * - Admin sees ALL uploaded problem statements (enabled + disabled)
 * - Students ONLY query where `isPublished == true` (required by Firestore Security Rules)
 */
export function subscribeProblemStatements({ isAdmin, onData, onError }) {
  const ref = collection(db, COLLECTIONS.PROBLEM_STATEMENTS)
  const q = isAdmin
    ? query(ref)
    : query(ref, or(where('isPublished', '==', true), where('isEnabled', '==', true)))

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id, // Hidden internal Firestore doc ID
        ...d.data(),
      }))
      onData(items)
    },
    (err) => {
      if (onError) onError(err)
    }
  )
}

/**
 * Subscribe to portal settings document (`settings/portal`).
 */
export function subscribePortalSettings(onData) {
  const ref = doc(db, 'settings', 'portal')
  return onSnapshot(ref, (snap) => {
    if (snap.exists()) onData(snap.data())
  })
}

/**
 * Subscribe to a single student's selection document (`selections/{uid}`).
 * Matches strict Firestore rule: students can only read their own selection.
 */
export function subscribeMySelection(uid, onData, onError) {
  const ref = doc(db, COLLECTIONS.SELECTIONS, uid)
  return onSnapshot(
    ref,
    (snap) => {
      onData(snap.exists() ? [{ id: snap.id, ...snap.data() }] : [])
    },
    (err) => {
      if (onError) onError(err)
    }
  )
}

/**
 * Subscribe to the signed-in user's own profile (`users/{uid}`) for real-time flags
 * like `selectionRemovedNotice`.
 */
export function subscribeMyUserDoc(uid, onData, onError) {
  const ref = doc(db, COLLECTIONS.USERS, uid)
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) onData({ uid: snap.id, ...snap.data() })
    },
    (err) => {
      if (onError) onError(err)
    }
  )
}

/**
 * Fetch or create `users/{uid}` when a user signs in via Firebase Auth.
const pendingUserSyncs = new Map()

/**
 * Fetch or create `users/{uid}` when a user signs in via Firebase Auth.
 * - Deduplicates concurrent calls for the same UID (e.g. onAuthStateChanged + loginWithGoogle).
 * - Never overwrites an existing administrator document or changes role.
 * - Reuses existing student profiles and updates `lastLoginAt` only.
 * - Rejects unverified or non-@klu.ac.in student accounts.
 */
export function syncSignedInUser(firebaseUser) {
  if (!firebaseUser) return Promise.resolve(null)

  const existingPromise = pendingUserSyncs.get(firebaseUser.uid)
  if (existingPromise) return existingPromise

  const syncPromise = _syncSignedInUserImpl(firebaseUser).finally(() => {
    pendingUserSyncs.delete(firebaseUser.uid)
  })
  pendingUserSyncs.set(firebaseUser.uid, syncPromise)
  return syncPromise
}

async function _syncSignedInUserImpl(firebaseUser) {
  const userRef = doc(db, COLLECTIONS.USERS, firebaseUser.uid)
  const snap = await getDoc(userRef)

  // 1) Existing user document (Admin or Student) — preserve existing fields!
  if (snap.exists()) {
    const existing = snap.data()

    // Check active status (support legacy docs without isActive if status === 'Active')
    const isActive = existing.isActive !== undefined ? existing.isActive === true : existing.status !== 'Disabled'
    if (!isActive) {
      throw new Error('Access denied. Your account is currently inactive.')
    }

    if (existing.role === 'admin') {
      // Preserve admin document completely; only update lastLoginAt
      await updateDoc(userRef, {
        lastLoginAt: serverTimestamp(),
      })
      return { uid: firebaseUser.uid, ...existing, isActive: true }
    }

    // Existing student: still verify KLU email & verification
    const email = (firebaseUser.email || existing.email || '').toLowerCase()
    if (!firebaseUser.emailVerified || !isValidKluEmail(email)) {
      throw new Error('Access denied. Please sign in using your official KLU college email ID.')
    }

    await updateDoc(userRef, {
      lastLoginAt: serverTimestamp(),
    })

    return {
      uid: firebaseUser.uid,
      ...existing,
      role: 'student',
      isActive: true,
    }
  }

  // 2) First-time login: only verified @klu.ac.in students can auto-create a profile
  const rawEmail = firebaseUser.email || ''
  const email = rawEmail.toLowerCase()
  if (!firebaseUser.emailVerified || !isValidKluEmail(email)) {
    throw new Error('Access denied. Please sign in using your official KLU college email ID.')
  }

  const derivedName =
    firebaseUser.displayName ||
    email
      .split('@')[0]
      .replace(/[._]/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())

  const newProfile = {
    name: derivedName,
    email: rawEmail,
    role: 'student',
    isActive: true,
    createdAt: serverTimestamp(),
    lastLoginAt: serverTimestamp(),
  }

  await setDoc(userRef, newProfile)
  return { uid: firebaseUser.uid, ...newProfile }
}

/**
 * Secure Selection:
 * 1) Calls the trusted Firebase Cloud Function (`selectProblemStatement`).
 * 2) If Cloud Functions are not deployed yet during local development, falls back
 *    to an atomic Firestore `runTransaction` that also verifies `isPublished === true`.
 */
export async function selectProblemSecurely({ problemDocId, user }) {
  try {
    const callable = httpsCallable(functions, CLOUD_FUNCTIONS.SELECT_PROBLEM)
    const response = await callable({ problemId: problemDocId })
    return response.data
  } catch (err) {
    const isNotDeployed =
      err?.code === 'functions/not-found' ||
      err?.code === 'functions/unavailable' ||
      err?.code === 'functions/internal' ||
      err?.message?.includes('Failed to fetch')

    if (!isNotDeployed) {
      throw new Error(err.message || 'Selection rejected.')
    }

    // Fallback atomic Firestore transaction when Cloud Functions aren't deployed yet
    const selectionRef = doc(db, COLLECTIONS.SELECTIONS, user.uid)
    const problemRef = doc(db, COLLECTIONS.PROBLEM_STATEMENTS, problemDocId)

    return runTransaction(db, async (transaction) => {
      const existingSelection = await transaction.get(selectionRef)
      if (existingSelection.exists()) {
        throw new Error('You have already selected a problem statement. Only one selection is allowed.')
      }

      const problemSnap = await transaction.get(problemRef)
      if (!problemSnap.exists()) {
        throw new Error('This problem statement no longer exists.')
      }

      const problem = problemSnap.data()
      const isEnabled = problem.isEnabled ?? problem.isPublished ?? problem.published ?? false
      if (isEnabled !== true) {
        throw new Error('This problem statement is currently disabled and cannot be selected.')
      }

      const maxTeams = Number(problem.capacity ?? problem.maxTeams ?? problem.maxCapacity ?? 4)
      const currentSelected = Number(problem.selectedCount ?? problem.selectedTeams ?? problem.selectionCount ?? 0)

      if (problem.status === 'closed' || problem.isManuallyClosed || currentSelected >= maxTeams) {
        throw new Error('This problem statement has reached maximum capacity and is CLOSED.')
      }

      const nextSelected = currentSelected + 1
      const nextStatus = nextSelected >= maxTeams ? 'closed' : 'available'

      transaction.update(problemRef, {
        selectedTeams: nextSelected,
        selectedCount: nextSelected,
        status: nextStatus,
        updatedAt: serverTimestamp(),
      })

      transaction.set(selectionRef, {
        studentId: user.uid,
        studentName: user.name,
        studentEmail: user.email,
        problemId: problemDocId,
        problemTitle: problem.title,
        problemDescription: problem.description || problem.shortDescription || '',
        submissionUrl: problem.submissionUrl || '',
        selectedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      })

      transaction.set(
        doc(db, COLLECTIONS.USERS, user.uid),
        { selectionRemovedNotice: false },
        { merge: true }
      )

      return {
        title: problem.title,
        remainingAfter: Math.max(0, maxTeams - nextSelected),
      }
    })
  }
}

/**
 * Admin-Only Change Student Selection (Cloud Function + Atomic Transaction fallback)
 */
export async function adminChangeSelectionSecurely({ studentUid, newProblemId, reason, adminUid }) {
  try {
    const callable = httpsCallable(functions, CLOUD_FUNCTIONS.ADMIN_CHANGE_SELECTION)
    const response = await callable({ studentUid, newProblemId, reason })
    return response.data
  } catch (err) {
    const isNotDeployed =
      err?.code === 'functions/not-found' ||
      err?.code === 'functions/unavailable' ||
      err?.code === 'functions/internal' ||
      err?.message?.includes('Failed to fetch')

    if (!isNotDeployed) throw new Error(err.message || 'Could not change selection.')

    const selectionRef = doc(db, COLLECTIONS.SELECTIONS, studentUid)
    const newProblemRef = doc(db, COLLECTIONS.PROBLEM_STATEMENTS, newProblemId)
    const auditRef = doc(collection(db, COLLECTIONS.AUDIT_LOGS))

    return runTransaction(db, async (tx) => {
      const selSnap = await tx.get(selectionRef)
      if (!selSnap.exists()) throw new Error('Student does not have an existing selection.')
      const sel = selSnap.data()
      if (sel.problemId === newProblemId) throw new Error('Student already has this problem statement.')

      const oldProblemRef = doc(db, COLLECTIONS.PROBLEM_STATEMENTS, sel.problemId)
      const oldProblemSnap = await tx.get(oldProblemRef)
      const newProblemSnap = await tx.get(newProblemRef)

      if (!newProblemSnap.exists()) throw new Error('Target problem statement not found.')
      const newProb = newProblemSnap.data()
      const newMax = Number(newProb.maxTeams ?? newProb.maxCapacity ?? 4)
      const newSelected = Number(newProb.selectedTeams ?? newProb.selectionCount ?? 0)
      if (newSelected >= newMax) throw new Error('The selected target problem statement is already full.')

      if (oldProblemSnap.exists()) {
        const oldProb = oldProblemSnap.data()
        const oldMax = Number(oldProb.capacity ?? oldProb.maxTeams ?? oldProb.maxCapacity ?? 4)
        const oldCount = Math.max(0, Number(oldProb.selectedCount ?? oldProb.selectedTeams ?? oldProb.selectionCount ?? 0) - 1)
        tx.update(oldProblemRef, {
          selectedTeams: oldCount,
          selectedCount: oldCount,
          status: oldCount < oldMax && !oldProb.isManuallyClosed ? 'available' : 'closed',
          updatedAt: serverTimestamp(),
        })
      }

      const nextNewCount = newSelected + 1
      tx.update(newProblemRef, {
        selectedTeams: nextNewCount,
        selectedCount: nextNewCount,
        status: nextNewCount >= newMax ? 'closed' : 'available',
        updatedAt: serverTimestamp(),
      })

      tx.update(selectionRef, {
        problemId: newProblemId,
        problemTitle: newProb.title,
        updatedByAdmin: adminUid,
        updatedAt: serverTimestamp(),
      })

      tx.set(auditRef, {
        studentUid,
        studentEmail: sel.studentEmail,
        previousProblemId: sel.problemId,
        previousProblemTitle: sel.problemTitle || 'Unknown',
        newProblemId,
        newProblemTitle: newProb.title,
        adminUid,
        actionType: 'CHANGE',
        reason: (reason || 'Changed by administrator').trim(),
        createdAt: serverTimestamp(),
      })

      return { newProblemTitle: newProb.title }
    }).then(async (res) => {
      await pruneAuditLogsClientFallback()
      return res
    })
  }
}

/**
 * Admin-Only Reset Student Selection (Cloud Function + Atomic Transaction fallback)
 */
export async function adminResetSelectionSecurely({ studentUid, reason, adminUid }) {
  try {
    const callable = httpsCallable(functions, CLOUD_FUNCTIONS.ADMIN_RESET_SELECTION)
    const response = await callable({ studentUid, reason })
    return response.data
  } catch (err) {
    const isNotDeployed =
      err?.code === 'functions/not-found' ||
      err?.code === 'functions/unavailable' ||
      err?.code === 'functions/internal' ||
      err?.message?.includes('Failed to fetch')

    if (!isNotDeployed) throw new Error(err.message || 'Could not reset selection.')

    const selectionRef = doc(db, COLLECTIONS.SELECTIONS, studentUid)
    const auditRef = doc(collection(db, COLLECTIONS.AUDIT_LOGS))

    return runTransaction(db, async (tx) => {
      const selSnap = await tx.get(selectionRef)
      if (!selSnap.exists()) throw new Error('This student does not have a selection to reset.')
      const sel = selSnap.data()

      const oldProblemRef = doc(db, COLLECTIONS.PROBLEM_STATEMENTS, sel.problemId)
      const oldProblemSnap = await tx.get(oldProblemRef)

      if (oldProblemSnap.exists()) {
        const oldProb = oldProblemSnap.data()
        const oldMax = Number(oldProb.maxTeams ?? oldProb.maxCapacity ?? 4)
        const oldCount = Math.max(0, Number(oldProb.selectedTeams ?? oldProb.selectionCount ?? 0) - 1)
        tx.update(oldProblemRef, {
          selectedTeams: oldCount,
          status: oldCount < oldMax && !oldProb.isManuallyClosed ? 'available' : 'closed',
          updatedAt: serverTimestamp(),
        })
      }

      tx.delete(selectionRef)

      tx.set(auditRef, {
        studentUid,
        studentEmail: sel.studentEmail,
        previousProblemId: sel.problemId,
        previousProblemTitle: sel.problemTitle || 'Unknown',
        newProblemId: null,
        newProblemTitle: null,
        adminUid,
        actionType: 'RESET',
        reason: (reason || 'Reset by administrator').trim(),
        createdAt: serverTimestamp(),
      })

      return { reset: true, studentEmail: sel.studentEmail }
    }).then(async (res) => {
      await pruneAuditLogsClientFallback()
      return res
    })
  }
}

// --- Admin CRUD Helpers (exact Firestore fields) ---

export async function createProblemInFirestore(payload) {
  const ref = collection(db, COLLECTIONS.PROBLEM_STATEMENTS)
  const cap = [2, 3, 4].includes(Number(payload.maxTeams)) ? Number(payload.maxTeams) : 4
  await addDoc(ref, {
    title: payload.title.trim(),
    description: payload.description.trim(),
    fullDescription: (payload.fullDescription || '').trim(),
    expectedSolution: (payload.expectedSolution || '').trim(),
    capacity: cap,
    maxTeams: cap,
    selectedCount: 0,
    selectedTeams: 0,
    isEnabled: false,
    isPublished: false, // DEFAULT STATUS: Always DISABLED on upload until Admin enables it
    status: 'available',
    submissionUrl: payload.submissionUrl || PORTAL_CONFIG.defaultSubmissionUrl,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

/**
 * Bulk-import validated dynamic CSV problem statements into Firestore using controlled batches.
 * Tracks each upload in `csvImports/{importBatchId}` and tags every created problem statement
 * with `importBatchId` and `importFileName`.
 */
export async function bulkImportProblemsInFirestore(
  rows,
  { fileName = 'imported.csv', defaultCapacity = 4, adminUser = null, onProgress } = {}
) {
  const ref = collection(db, COLLECTIONS.PROBLEM_STATEMENTS)
  const batchMetaRef = doc(collection(db, COLLECTIONS.CSV_IMPORTS))
  const importBatchId = batchMetaRef.id
  const cap = [2, 3, 4].includes(Number(defaultCapacity)) ? Number(defaultCapacity) : 4
  const total = rows.length
  const BATCH_SIZE = 250

  let processed = 0
  let succeededCount = 0
  const failedRows = []

  for (let i = 0; i < total; i += BATCH_SIZE) {
    const chunk = rows.slice(i, i + BATCH_SIZE)
    const batch = writeBatch(db)

    chunk.forEach((row) => {
      const newDocRef = doc(ref)
      batch.set(newDocRef, {
        // CSV batch tracking
        importBatchId,
        importFileName: fileName,

        // Imported CSV structure (original headers & values preserved intact)
        csvHeaders: row.headers || Object.keys(row.csvData || {}),
        csvData: row.csvData || {},

        // System-managed display & selection fields
        title: row.title,
        description: row.description,
        fullDescription: row.description,
        expectedSolution: '',
        capacity: cap,
        maxTeams: cap,
        selectedCount: 0,
        selectedTeams: 0,
        isEnabled: false,
        isPublished: false, // DEFAULT STATUS: Always DISABLED on upload until Admin enables it
        status: 'available',
        submissionUrl: PORTAL_CONFIG.defaultSubmissionUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    })

    try {
      await batch.commit()
      processed += chunk.length
      succeededCount += chunk.length
    } catch (err) {
      processed += chunk.length
      const errMsg = err?.message || 'Failed to commit Firestore batch.'
      chunk.forEach((row) => {
        failedRows.push({
          rowNumber: row.rowNumber,
          title: row.title,
          error: errMsg,
        })
      })
    }

    if (onProgress) {
      onProgress({
        processed,
        total,
        succeededCount,
        failedCount: failedRows.length,
      })
    }
  }

  if (succeededCount > 0) {
    const columnCount = rows[0]?.headers?.length || Object.keys(rows[0]?.csvData || {}).length
    await setDoc(batchMetaRef, {
      importBatchId,
      fileName,
      importedAt: serverTimestamp(),
      recordCount: succeededCount,
      totalRowsAttempted: total,
      columnCount,
      status: failedRows.length === 0 ? 'Imported' : 'Partial',
      adminUid: adminUser?.uid || '',
      adminEmail: adminUser?.email || '',
    })
  }

  return {
    importBatchId,
    total,
    succeededCount,
    failedRows,
  }
}

export async function updateProblemInFirestore(docId, updates) {
  const ref = doc(db, COLLECTIONS.PROBLEM_STATEMENTS, docId)
  await updateDoc(ref, {
    ...updates,
    updatedAt: serverTimestamp(),
  })
}

/**
 * Admin-Only Toggle Single Problem Statement Visibility (Cloud Function + Firestore fallback)
 */
export async function adminToggleProblemVisibilitySecurely({ problemDocId, isEnabled }) {
  try {
    const callable = httpsCallable(functions, CLOUD_FUNCTIONS.ADMIN_TOGGLE_PROBLEM_VISIBILITY)
    const response = await callable({ problemId: problemDocId, isEnabled: Boolean(isEnabled) })
    return response.data
  } catch (err) {
    const isNotDeployed =
      err?.code === 'functions/not-found' ||
      err?.code === 'functions/unavailable' ||
      err?.code === 'functions/internal' ||
      err?.message?.includes('Failed to fetch')

    if (!isNotDeployed) throw new Error(err.message || 'Could not update problem statement status.')

    const nextVal = Boolean(isEnabled)
    const problemRef = doc(db, COLLECTIONS.PROBLEM_STATEMENTS, problemDocId)
    await updateDoc(problemRef, {
      isEnabled: nextVal,
      isPublished: nextVal,
      updatedAt: serverTimestamp(),
    })

    return {
      success: true,
      problemId: problemDocId,
      isEnabled: nextVal,
    }
  }
}

/**
 * Admin-Only Bulk Enable All / Disable All Problem Statements (Cloud Function + Paginated Batch fallback)
 */
export async function adminBulkSetProblemVisibilitySecurely({ isEnabled }) {
  const nextVal = Boolean(isEnabled)
  try {
    const callable = httpsCallable(functions, CLOUD_FUNCTIONS.ADMIN_BULK_SET_PROBLEM_VISIBILITY)
    const response = await callable({ isEnabled: nextVal })
    return response.data
  } catch (err) {
    const isNotDeployed =
      err?.code === 'functions/not-found' ||
      err?.code === 'functions/unavailable' ||
      err?.code === 'functions/internal' ||
      err?.message?.includes('Failed to fetch')

    if (!isNotDeployed) throw new Error(err.message || 'Could not update problem statements.')

    const PAGE_SIZE = 400
    let lastDoc = null
    let totalCount = 0
    let updatedCount = 0

    while (true) {
      const constraints = [orderBy(documentId()), limit(PAGE_SIZE)]
      if (lastDoc) constraints.push(startAfter(lastDoc))
      const pageQuery = query(collection(db, COLLECTIONS.PROBLEM_STATEMENTS), ...constraints)
      const snap = await getDocs(pageQuery)
      if (snap.empty) break

      totalCount += snap.docs.length
      const batch = writeBatch(db)
      let batchOps = 0

      for (const docSnap of snap.docs) {
        const data = docSnap.data()
        const currentEnabled = Boolean(data.isEnabled ?? data.isPublished ?? false)
        if (currentEnabled !== nextVal || data.isEnabled !== nextVal || data.isPublished !== nextVal) {
          batch.update(docSnap.ref, {
            isEnabled: nextVal,
            isPublished: nextVal,
            updatedAt: serverTimestamp(),
          })
          batchOps += 1
          if (currentEnabled !== nextVal) {
            updatedCount += 1
          }
        }
      }

      if (batchOps > 0) {
        await batch.commit()
      }

      lastDoc = snap.docs[snap.docs.length - 1]
      if (snap.docs.length < PAGE_SIZE) break
    }

    return {
      success: true,
      isEnabled: nextVal,
      updatedCount,
      totalCount,
    }
  }
}

/**
 * Admin-Only Reset Problem Statement (Cloud Function + Chunked Batch fallback)
 */
export async function adminResetProblemSecurely({ problemDocId, adminUser }) {
  try {
    const callable = httpsCallable(functions, CLOUD_FUNCTIONS.ADMIN_RESET_PROBLEM)
    const response = await callable({ problemId: problemDocId })
    return response.data
  } catch (err) {
    const isNotDeployed =
      err?.code === 'functions/not-found' ||
      err?.code === 'functions/unavailable' ||
      err?.code === 'functions/internal' ||
      err?.message?.includes('Failed to fetch')

    if (!isNotDeployed) throw new Error(err.message || 'Could not reset problem statement.')

    const problemRef = doc(db, COLLECTIONS.PROBLEM_STATEMENTS, problemDocId)
    const problemSnap = await getDoc(problemRef)
    if (!problemSnap.exists()) throw new Error('Problem statement not found.')
    const problemData = problemSnap.data()
    const maxCapacity = Number(problemData.capacity ?? problemData.maxTeams ?? problemData.maxCapacity ?? 4)

    const selSnap = await getDocs(
      query(collection(db, COLLECTIONS.SELECTIONS), where('problemId', '==', problemDocId))
    )
    const affectedDocs = selSnap.docs

    const CHUNK_SIZE = 400
    for (let i = 0; i < affectedDocs.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db)
      for (const sDoc of affectedDocs.slice(i, i + CHUNK_SIZE)) {
        batch.delete(sDoc.ref)
      }
      await batch.commit()
    }

    const finalBatch = writeBatch(db)
    finalBatch.update(problemRef, {
      selectedCount: 0,
      selectedTeams: 0,
      selectionCount: 0,
      status: problemData.isManuallyClosed ? 'closed' : 'available',
      updatedAt: serverTimestamp(),
    })

    const auditRef = doc(collection(db, COLLECTIONS.AUDIT_LOGS))
    finalBatch.set(auditRef, {
      studentUid: 'ALL_AFFECTED',
      studentEmail: `${affectedDocs.length} student(s)`,
      previousProblemId: problemDocId,
      previousProblemTitle: problemData.title || 'Untitled Problem',
      newProblemId: null,
      newProblemTitle: null,
      adminUid: adminUser.uid,
      actionType: 'RESET_PROBLEM',
      reason: `Problem statement reset (${affectedDocs.length} selection(s) cleared)`,
      createdAt: serverTimestamp(),
    })

    await finalBatch.commit()
    await pruneAuditLogsClientFallback()

    return {
      reset: true,
      title: problemData.title,
      maxCapacity,
      affectedCount: affectedDocs.length,
    }
  }
}

/**
 * Admin-Only Reset ALL Student Selections (Cloud Function + Chunked Batch fallback)
 */
export async function adminResetAllSelectionsSecurely({ adminUser }) {
  try {
    const callable = httpsCallable(functions, CLOUD_FUNCTIONS.ADMIN_RESET_ALL_SELECTIONS)
    const response = await callable({})
    return response.data
  } catch (err) {
    const isNotDeployed =
      err?.code === 'functions/not-found' ||
      err?.code === 'functions/unavailable' ||
      err?.code === 'functions/internal' ||
      err?.code === 'functions/unknown' ||
      err?.message?.includes('Failed to fetch') ||
      err?.message?.includes('CORS') ||
      err?.message?.includes('network')

    if (!isNotDeployed) throw new Error(err.message || 'Could not reset all student selections.')

    try {
      const selSnap = await getDocs(collection(db, COLLECTIONS.SELECTIONS))
      const affectedDocs = selSnap.docs
      const affectedCount = affectedDocs.length

      const CHUNK_SIZE = 400
      for (let i = 0; i < affectedDocs.length; i += CHUNK_SIZE) {
        const batch = writeBatch(db)
        for (const sDoc of affectedDocs.slice(i, i + CHUNK_SIZE)) {
          batch.delete(sDoc.ref)
        }
        await batch.commit()
      }

      const probSnap = await getDocs(collection(db, COLLECTIONS.PROBLEM_STATEMENTS))
      const problemDocs = probSnap.docs
      for (let i = 0; i < problemDocs.length; i += CHUNK_SIZE) {
        const batch = writeBatch(db)
        for (const pDoc of problemDocs.slice(i, i + CHUNK_SIZE)) {
          const pData = pDoc.data()
          batch.update(pDoc.ref, {
            selectedCount: 0,
            selectedTeams: 0,
            selectionCount: 0,
            status: pData.isManuallyClosed ? 'closed' : 'available',
            updatedAt: serverTimestamp(),
          })
        }
        await batch.commit()
      }

      await addDoc(collection(db, COLLECTIONS.AUDIT_LOGS), {
        studentUid: 'ALL_STUDENTS',
        studentEmail: `${affectedCount} student(s)`,
        previousProblemId: 'ALL_PROBLEMS',
        previousProblemTitle: 'All Active Selections',
        newProblemId: null,
        newProblemTitle: null,
        adminUid: adminUser.uid,
        adminEmail: adminUser.email || '',
        affectedCount,
        actionType: 'RESET_ALL_SELECTIONS',
        reason: 'Reset all student selections',
        createdAt: serverTimestamp(),
      })

      await pruneAuditLogsClientFallback()

      return {
        reset: true,
        affectedCount,
        resetProblemsCount: problemDocs.length,
      }
    } catch (fsErr) {
      if (fsErr?.code === 'permission-denied') {
        throw new Error(
          'Permission denied by Firestore Security Rules. Publish the updated firestore.rules (allowing admin delete on /selections) or deploy Cloud Functions.'
        )
      }
      throw new Error(fsErr?.message || 'Database error while resetting student selections.')
    }
  }
}

/**
 * Admin-Only Delete Problem Statement (Cloud Function + Chunked Batch fallback)
 * - Allows deletion even if students have already selected it
 * - Removes affected `selections/{uid}` records in safe chunks (< 500 ops/batch)
 * - Marks `users/{uid}.selectionRemovedNotice = true`
 * - Writes audit history to `deletionHistory`
 */
export async function adminDeleteProblemSecurely({ problemDocId, adminUser }) {
  try {
    const callable = httpsCallable(functions, CLOUD_FUNCTIONS.ADMIN_DELETE_PROBLEM)
    const response = await callable({ problemId: problemDocId })
    return response.data
  } catch (err) {
    const isNotDeployed =
      err?.code === 'functions/not-found' ||
      err?.code === 'functions/unavailable' ||
      err?.code === 'functions/internal' ||
      err?.message?.includes('Failed to fetch')

    if (!isNotDeployed) throw new Error(err.message || 'Could not delete problem statement.')

    const problemRef = doc(db, COLLECTIONS.PROBLEM_STATEMENTS, problemDocId)
    const problemSnap = await getDoc(problemRef)
    if (!problemSnap.exists()) throw new Error('Problem statement not found.')
    const problemData = problemSnap.data()

    const selSnap = await getDocs(
      query(collection(db, COLLECTIONS.SELECTIONS), where('problemId', '==', problemDocId))
    )
    const affectedDocs = selSnap.docs
    const affectedStudentUids = affectedDocs.map((d) => d.data().studentId || d.id)

    const CHUNK_SIZE = 200
    for (let i = 0; i < affectedDocs.length; i += CHUNK_SIZE) {
      const chunk = affectedDocs.slice(i, i + CHUNK_SIZE)
      const batch = writeBatch(db)
      for (const sDoc of chunk) {
        const studentUid = sDoc.data().studentId || sDoc.id
        batch.delete(sDoc.ref)
        batch.set(
          doc(db, COLLECTIONS.USERS, studentUid),
          {
            selectionRemovedNotice: true,
            selectionRemovedAt: serverTimestamp(),
          },
          { merge: true }
        )
      }
      await batch.commit()
    }

    const finalBatch = writeBatch(db)
    finalBatch.delete(problemRef)
    const historyRef = doc(collection(db, COLLECTIONS.DELETION_HISTORY))
    finalBatch.set(historyRef, {
      deletedProblemTitle: problemData.title || 'Untitled Problem',
      deletedProblemId: problemDocId,
      adminUid: adminUser.uid,
      adminEmail: adminUser.email || '',
      affectedStudentCount: affectedStudentUids.length,
      affectedStudentUids,
      deletedAt: serverTimestamp(),
    })
    await finalBatch.commit()

    return {
      deleted: true,
      deletedProblemTitle: problemData.title,
      affectedStudentCount: affectedStudentUids.length,
    }
  }
}

/**
 * Admin-Only Delete ALL Problem Statements (Cloud Function + Chunked Batch fallback)
 */
export async function adminDeleteAllProblemsSecurely({ adminUser }) {
  try {
    const callable = httpsCallable(functions, CLOUD_FUNCTIONS.ADMIN_DELETE_ALL_PROBLEMS)
    const response = await callable({})
    return response.data
  } catch (err) {
    const isNotDeployed =
      err?.code === 'functions/not-found' ||
      err?.code === 'functions/unavailable' ||
      err?.code === 'functions/internal' ||
      err?.message?.includes('Failed to fetch')

    if (!isNotDeployed) throw new Error(err.message || 'Could not delete all problem statements.')

    const selSnap = await getDocs(collection(db, COLLECTIONS.SELECTIONS))
    const affectedSelDocs = selSnap.docs
    const affectedStudentUids = affectedSelDocs.map((d) => d.data().studentId || d.id)

    const SEL_CHUNK = 200
    for (let i = 0; i < affectedSelDocs.length; i += SEL_CHUNK) {
      const chunk = affectedSelDocs.slice(i, i + SEL_CHUNK)
      const batch = writeBatch(db)
      for (const sDoc of chunk) {
        const studentUid = sDoc.data().studentId || sDoc.id
        batch.delete(sDoc.ref)
        batch.set(
          doc(db, COLLECTIONS.USERS, studentUid),
          {
            selectionRemovedNotice: true,
            selectionRemovedAt: serverTimestamp(),
          },
          { merge: true }
        )
      }
      await batch.commit()
    }

    const probSnap = await getDocs(collection(db, COLLECTIONS.PROBLEM_STATEMENTS))
    const problemDocs = probSnap.docs
    const PROB_CHUNK = 400
    for (let i = 0; i < problemDocs.length; i += PROB_CHUNK) {
      const chunk = problemDocs.slice(i, i + PROB_CHUNK)
      const batch = writeBatch(db)
      for (const pDoc of chunk) {
        batch.delete(pDoc.ref)
      }
      await batch.commit()
    }

    const impSnap = await getDocs(collection(db, COLLECTIONS.CSV_IMPORTS))
    const activeImps = impSnap.docs.filter((d) => d.data().status !== 'Deleted')
    for (let i = 0; i < activeImps.length; i += PROB_CHUNK) {
      const chunk = activeImps.slice(i, i + PROB_CHUNK)
      const batch = writeBatch(db)
      for (const impDoc of chunk) {
        batch.update(impDoc.ref, {
          status: 'Deleted',
          deletedAt: serverTimestamp(),
          deletedByAdminUid: adminUser.uid,
        })
      }
      await batch.commit()
    }

    const finalBatch = writeBatch(db)
    const auditRef = doc(collection(db, COLLECTIONS.AUDIT_LOGS))
    finalBatch.set(auditRef, {
      studentUid: 'ALL_AFFECTED',
      studentEmail: `${affectedStudentUids.length} student(s)`,
      previousProblemId: 'ALL_PROBLEMS',
      previousProblemTitle: `All Problem Statements (${problemDocs.length})`,
      newProblemId: null,
      newProblemTitle: null,
      adminUid: adminUser.uid,
      adminEmail: adminUser.email || '',
      actionType: 'DELETE_ALL_PROBLEMS',
      deletionType: 'DELETE_ALL_PROBLEMS',
      csvFileName: null,
      importBatchId: null,
      deletedProblemCount: problemDocs.length,
      affectedStudentCount: affectedStudentUids.length,
      reason: `Deleted all ${problemDocs.length} problem statement(s)`,
      createdAt: serverTimestamp(),
    })

    const historyRef = doc(collection(db, COLLECTIONS.DELETION_HISTORY))
    finalBatch.set(historyRef, {
      deletedProblemTitle: `All Problem Statements (${problemDocs.length})`,
      deletedProblemId: 'ALL_PROBLEMS',
      deletionType: 'DELETE_ALL_PROBLEMS',
      csvFileName: null,
      importBatchId: null,
      deletedProblemCount: problemDocs.length,
      adminUid: adminUser.uid,
      adminEmail: adminUser.email || '',
      affectedStudentCount: affectedStudentUids.length,
      affectedStudentUids,
      deletedAt: serverTimestamp(),
    })

    await finalBatch.commit()
    await pruneAuditLogsClientFallback()

    return {
      deleted: true,
      deletedProblemCount: problemDocs.length,
      affectedStudentCount: affectedStudentUids.length,
    }
  }
}

/**
 * Admin-Only Delete a Specific CSV Import Batch (Cloud Function + Chunked Batch fallback)
 */
export async function adminDeleteCsvImportSecurely({ importBatchId, adminUser }) {
  try {
    const callable = httpsCallable(functions, CLOUD_FUNCTIONS.ADMIN_DELETE_CSV_IMPORT)
    const response = await callable({ importBatchId })
    return response.data
  } catch (err) {
    const isNotDeployed =
      err?.code === 'functions/not-found' ||
      err?.code === 'functions/unavailable' ||
      err?.code === 'functions/internal' ||
      err?.message?.includes('Failed to fetch')

    if (!isNotDeployed) throw new Error(err.message || 'Could not remove imported CSV.')

    const importRef = doc(db, COLLECTIONS.CSV_IMPORTS, importBatchId)
    const importSnap = await getDoc(importRef)
    const csvFileName = importSnap.exists() ? importSnap.data().fileName || 'Unknown CSV' : 'Unknown CSV'

    const probSnap = await getDocs(
      query(collection(db, COLLECTIONS.PROBLEM_STATEMENTS), where('importBatchId', '==', importBatchId))
    )
    const problemDocs = probSnap.docs
    const problemIdSet = new Set(problemDocs.map((d) => d.id))

    const allSelSnap = await getDocs(collection(db, COLLECTIONS.SELECTIONS))
    const affectedSelDocs = allSelSnap.docs.filter((d) => problemIdSet.has(d.data().problemId))
    const affectedStudentUids = affectedSelDocs.map((d) => d.data().studentId || d.id)

    const SEL_CHUNK = 200
    for (let i = 0; i < affectedSelDocs.length; i += SEL_CHUNK) {
      const chunk = affectedSelDocs.slice(i, i + SEL_CHUNK)
      const batch = writeBatch(db)
      for (const sDoc of chunk) {
        const studentUid = sDoc.data().studentId || sDoc.id
        batch.delete(sDoc.ref)
        batch.set(
          doc(db, COLLECTIONS.USERS, studentUid),
          {
            selectionRemovedNotice: true,
            selectionRemovedAt: serverTimestamp(),
          },
          { merge: true }
        )
      }
      await batch.commit()
    }

    const PROB_CHUNK = 400
    for (let i = 0; i < problemDocs.length; i += PROB_CHUNK) {
      const chunk = problemDocs.slice(i, i + PROB_CHUNK)
      const batch = writeBatch(db)
      for (const pDoc of chunk) {
        batch.delete(pDoc.ref)
      }
      await batch.commit()
    }

    const finalBatch = writeBatch(db)
    if (importSnap.exists()) {
      finalBatch.update(importRef, {
        status: 'Deleted',
        deletedAt: serverTimestamp(),
        deletedByAdminUid: adminUser.uid,
      })
    }

    const auditRef = doc(collection(db, COLLECTIONS.AUDIT_LOGS))
    finalBatch.set(auditRef, {
      studentUid: 'ALL_AFFECTED',
      studentEmail: `${affectedStudentUids.length} student(s)`,
      previousProblemId: importBatchId,
      previousProblemTitle: `CSV Import: ${csvFileName}`,
      newProblemId: null,
      newProblemTitle: null,
      adminUid: adminUser.uid,
      adminEmail: adminUser.email || '',
      actionType: 'DELETE_CSV_IMPORT',
      deletionType: 'DELETE_CSV_IMPORT',
      csvFileName,
      importBatchId,
      deletedProblemCount: problemDocs.length,
      affectedStudentCount: affectedStudentUids.length,
      reason: `Removed CSV import "${csvFileName}" (${problemDocs.length} problem(s))`,
      createdAt: serverTimestamp(),
    })

    const historyRef = doc(collection(db, COLLECTIONS.DELETION_HISTORY))
    finalBatch.set(historyRef, {
      deletedProblemTitle: `CSV Import: ${csvFileName}`,
      deletedProblemId: importBatchId,
      deletionType: 'DELETE_CSV_IMPORT',
      csvFileName,
      importBatchId,
      deletedProblemCount: problemDocs.length,
      adminUid: adminUser.uid,
      adminEmail: adminUser.email || '',
      affectedStudentCount: affectedStudentUids.length,
      affectedStudentUids,
      deletedAt: serverTimestamp(),
    })

    await finalBatch.commit()
    await pruneAuditLogsClientFallback()

    return {
      deleted: true,
      importBatchId,
      csvFileName,
      deletedProblemCount: problemDocs.length,
      affectedStudentCount: affectedStudentUids.length,
    }
  }
}

export async function deleteProblemInFirestore(docId) {
  const ref = doc(db, COLLECTIONS.PROBLEM_STATEMENTS, docId)
  await deleteDoc(ref)
}

export async function createAnnouncementInFirestore(payload) {
  const ref = collection(db, COLLECTIONS.ANNOUNCEMENTS)
  await addDoc(ref, {
    title: payload.title.trim(),
    category: payload.category || 'Update',
    priority: payload.priority || 'normal',
    message: payload.message.trim(),
    published: Boolean(payload.published),
    author: 'HackPortal Admin',
    date: payload.published ? null : 'Draft',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function updateAnnouncementInFirestore(docId, updates) {
  const ref = doc(db, COLLECTIONS.ANNOUNCEMENTS, docId)
  await updateDoc(ref, {
    ...updates,
    updatedAt: serverTimestamp(),
  })
}

export async function deleteAnnouncementInFirestore(docId) {
  const ref = doc(db, COLLECTIONS.ANNOUNCEMENTS, docId)
  await deleteDoc(ref)
}

export async function savePortalSettingsInFirestore(updates) {
  const ref = doc(db, 'settings', 'portal')
  await setDoc(ref, updates, { merge: true })
}

export async function seedSampleProblemsToFirestore() {
  const ref = collection(db, COLLECTIONS.PROBLEM_STATEMENTS)
  const existing = await getDocs(ref)
  if (!existing.empty) {
    return { seeded: 0, message: 'Firestore already has problem statements.' }
  }

  for (const item of INITIAL_PROBLEM_STATEMENTS) {
    await addDoc(ref, {
      title: item.title,
      description: item.shortDescription,
      fullDescription: item.fullDescription,
      expectedSolution: item.expectedSolution,
      maxTeams: item.maxCapacity,
      selectedTeams: 0,
      isPublished: false, // Default DISABLED
      status: 'available',
      submissionUrl: item.submissionUrl,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  }

  return {
    seeded: INITIAL_PROBLEM_STATEMENTS.length,
    message: `Uploaded ${INITIAL_PROBLEM_STATEMENTS.length} problem statements (disabled by default). Enable any problem to make it visible to students.`,
  }
}
