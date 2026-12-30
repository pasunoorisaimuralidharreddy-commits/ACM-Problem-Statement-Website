const { onCall, HttpsError } = require('firebase-functions/v2/https')
const { onDocumentCreated } = require('firebase-functions/v2/firestore')
const admin = require('firebase-admin')

admin.initializeApp()
const db = admin.firestore()

const MAX_AUDIT_LOGS = 5
const AUDIT_DELETE_BATCH_LIMIT = 450

function getAuditTimestampMillis(docSnap) {
  const data = docSnap.data() || {}
  const createdAt = data.createdAt
  if (createdAt && typeof createdAt.toMillis === 'function') {
    return createdAt.toMillis()
  }
  if (createdAt && typeof createdAt.seconds === 'number') {
    return createdAt.seconds * 1000 + Math.floor((createdAt.nanoseconds || 0) / 1e6)
  }
  if (docSnap.createTime && typeof docSnap.createTime.toMillis === 'function') {
    return docSnap.createTime.toMillis()
  }
  return 0
}

function compareAuditDocsNewestFirst(a, b) {
  const timeDiff = getAuditTimestampMillis(b) - getAuditTimestampMillis(a)
  if (timeDiff !== 0) return timeDiff

  const createA = a.createTime && typeof a.createTime.toMillis === 'function' ? a.createTime.toMillis() : 0
  const createB = b.createTime && typeof b.createTime.toMillis === 'function' ? b.createTime.toMillis() : 0
  if (createB !== createA) return createB - createA

  return b.id.localeCompare(a.id)
}

/**
 * Transactionally enforces a strict maximum of 5 audit log records in Firestore,
 * retaining the newest records by actual Firebase server timestamp and deleting
 * older records in safe chunks within Firestore batch/transaction limits.
 */
async function pruneAuditLogs() {
  const auditCol = db.collection('auditLogs')
  let hasMoreToDelete = true

  while (hasMoreToDelete) {
    hasMoreToDelete = await db.runTransaction(async (tx) => {
      const snap = await tx.get(auditCol.orderBy('createdAt', 'desc'))
      if (snap.size <= MAX_AUDIT_LOGS) {
        return false
      }

      const sortedDocs = [...snap.docs].sort(compareAuditDocsNewestFirst)
      const docsToDelete = sortedDocs.slice(MAX_AUDIT_LOGS)
      const chunk = docsToDelete.slice(0, AUDIT_DELETE_BATCH_LIMIT)

      for (const docSnap of chunk) {
        tx.delete(docSnap.ref)
      }

      return docsToDelete.length > AUDIT_DELETE_BATCH_LIMIT
    })
  }
}

/**
 * Automatic Audit Log Maintenance Trigger:
 * Fires whenever a new record is created in `auditLogs/{logId}`, ensures a real
 * Firebase server timestamp is present, and permanently deletes records older
 * than the latest 5.
 */
exports.maintainAuditLogLimit = onDocumentCreated('auditLogs/{logId}', async (event) => {
  const snap = event.data
  if (!snap) return

  const data = snap.data() || {}
  if (!data.createdAt) {
    await snap.ref.update({
      createdAt: snap.createTime || admin.firestore.FieldValue.serverTimestamp(),
    })
  }

  await pruneAuditLogs()
})

async function assertAdmin(uid) {
  const snap = await db.collection('users').doc(uid).get()
  if (!snap.exists || snap.data().role !== 'admin' || snap.data().isActive !== true) {
    throw new HttpsError('permission-denied', 'Only active administrators can perform this action.')
  }
  return snap.data()
}

/**
 * Student Selection (Atomic Transaction):
 * - Verified @klu.ac.in students only
 * - Problem must have isPublished === true
 * - Prevents duplicate selections & overbooking
 */
exports.selectProblemStatement = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Please sign in first.')
  }

  const uid = request.auth.uid
  const email = (request.auth.token.email || '').toLowerCase()
  if (!email.endsWith('@klu.ac.in')) {
    throw new HttpsError('permission-denied', 'Only @klu.ac.in student accounts can select a problem.')
  }

  const problemId = request.data?.problemId
  if (!problemId || typeof problemId !== 'string') {
    throw new HttpsError('invalid-argument', 'Missing problem reference.')
  }

  const userRef = db.collection('users').doc(uid)
  const selectionRef = db.collection('selections').doc(uid)
  const problemRef = db.collection('problemStatements').doc(problemId)

  return db.runTransaction(async (tx) => {
    const userSnap = await tx.get(userRef)
    if (userSnap.exists && userSnap.data().role === 'admin') {
      throw new HttpsError('permission-denied', 'Administrators cannot select student problems.')
    }

    const existingSel = await tx.get(selectionRef)
    if (existingSel.exists) {
      throw new HttpsError('already-exists', 'You have already selected a problem statement.')
    }

    const problemSnap = await tx.get(problemRef)
    if (!problemSnap.exists) {
      throw new HttpsError('not-found', 'Problem statement not found.')
    }

    const problem = problemSnap.data()
    const isEnabled = problem.isEnabled ?? problem.isPublished ?? false
    if (isEnabled !== true) {
      throw new HttpsError('failed-precondition', 'This problem statement is currently disabled.')
    }

    const maxTeams = Number(problem.capacity ?? problem.maxTeams ?? 4)
    const currentSelected = Number(problem.selectedCount ?? problem.selectedTeams ?? 0)

    if (problem.status === 'closed' || problem.isManuallyClosed === true || currentSelected >= maxTeams) {
      throw new HttpsError('failed-precondition', 'This problem statement is full and CLOSED.')
    }

    const nextSelected = currentSelected + 1
    const nextStatus = nextSelected >= maxTeams ? 'closed' : 'available'

    tx.update(problemRef, {
      selectedTeams: nextSelected,
      selectedCount: nextSelected,
      status: nextStatus,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    })

    tx.set(selectionRef, {
      studentId: uid,
      studentName: userSnap.exists ? userSnap.data().name : email.split('@')[0],
      studentEmail: email,
      problemId,
      problemTitle: problem.title,
      problemDescription: problem.description || problem.shortDescription || '',
      submissionUrl: problem.submissionUrl || '',
      selectedAt: admin.firestore.FieldValue.serverTimestamp(),
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    })

    tx.set(
      userRef,
      { selectionRemovedNotice: false },
      { merge: true }
    )

    return {
      title: problem.title,
      remainingAfter: Math.max(0, maxTeams - nextSelected),
    }
  })
})

/**
 * Admin-Only Change Student Selection (Atomic Transaction + Audit Log)
 */
exports.adminChangeSelection = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in first.')
  await assertAdmin(request.auth.uid)

  const { studentUid, newProblemId, reason } = request.data || {}
  if (!studentUid || !newProblemId) {
    throw new HttpsError('invalid-argument', 'studentUid and newProblemId are required.')
  }

  const selectionRef = db.collection('selections').doc(studentUid)
  const newProblemRef = db.collection('problemStatements').doc(newProblemId)
  const auditRef = db.collection('auditLogs').doc()

  return db.runTransaction(async (tx) => {
    const selSnap = await tx.get(selectionRef)
    if (!selSnap.exists) {
      throw new HttpsError('not-found', 'This student does not have an existing selection.')
    }
    const sel = selSnap.data()
    if (sel.problemId === newProblemId) {
      throw new HttpsError('invalid-argument', 'Student is already assigned to this problem statement.')
    }

    const oldProblemRef = db.collection('problemStatements').doc(sel.problemId)
    const oldProblemSnap = await tx.get(oldProblemRef)
    const newProblemSnap = await tx.get(newProblemRef)

    if (!newProblemSnap.exists) {
      throw new HttpsError('not-found', 'Target problem statement not found.')
    }

    const newProb = newProblemSnap.data()
    const newMax = Number(newProb.maxTeams || 4)
    const newSelected = Number(newProb.selectedTeams || 0)

    if (newSelected >= newMax) {
      throw new HttpsError('failed-precondition', 'The selected target problem statement is already full.')
    }

    // Release old slot
    if (oldProblemSnap.exists) {
      const oldProb = oldProblemSnap.data()
      const oldMax = Number(oldProb.capacity ?? oldProb.maxTeams ?? 4)
      const oldCount = Math.max(0, Number(oldProb.selectedCount ?? oldProb.selectedTeams ?? 0) - 1)
      tx.update(oldProblemRef, {
        selectedTeams: oldCount,
        selectedCount: oldCount,
        status: oldCount < oldMax && !oldProb.isManuallyClosed ? 'available' : 'closed',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      })
    }

    // Reserve new slot
    const nextNewCount = newSelected + 1
    tx.update(newProblemRef, {
      selectedTeams: nextNewCount,
      selectedCount: nextNewCount,
      status: nextNewCount >= newMax ? 'closed' : 'available',
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    })

    tx.update(selectionRef, {
      problemId: newProblemId,
      problemTitle: newProb.title,
      updatedByAdmin: request.auth.uid,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    })

    tx.set(auditRef, {
      studentUid,
      studentEmail: sel.studentEmail,
      previousProblemId: sel.problemId,
      previousProblemTitle: sel.problemTitle || 'Unknown',
      newProblemId,
      newProblemTitle: newProb.title,
      adminUid: request.auth.uid,
      actionType: 'CHANGE',
      reason: (reason || 'Changed by administrator').trim(),
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    })

    return { newProblemTitle: newProb.title }
  })
})

/**
 * Admin-Only Reset Student Selection (Atomic Transaction + Audit Log)
 */
exports.adminResetSelection = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in first.')
  await assertAdmin(request.auth.uid)

  const { studentUid, reason } = request.data || {}
  if (!studentUid) {
    throw new HttpsError('invalid-argument', 'studentUid is required.')
  }

  const selectionRef = db.collection('selections').doc(studentUid)
  const auditRef = db.collection('auditLogs').doc()

  return db.runTransaction(async (tx) => {
    const selSnap = await tx.get(selectionRef)
    if (!selSnap.exists) {
      throw new HttpsError('not-found', 'This student does not have a selection to reset.')
    }

    const sel = selSnap.data()
    const oldProblemRef = db.collection('problemStatements').doc(sel.problemId)
    const oldProblemSnap = await tx.get(oldProblemRef)

    if (oldProblemSnap.exists) {
      const oldProb = oldProblemSnap.data()
      const oldMax = Number(oldProb.capacity ?? oldProb.maxTeams ?? 4)
      const oldCount = Math.max(0, Number(oldProb.selectedCount ?? oldProb.selectedTeams ?? 0) - 1)
      tx.update(oldProblemRef, {
        selectedTeams: oldCount,
        selectedCount: oldCount,
        status: oldCount < oldMax && !oldProb.isManuallyClosed ? 'available' : 'closed',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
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
      adminUid: request.auth.uid,
      actionType: 'RESET',
      reason: (reason || 'Reset by administrator').trim(),
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    })

    return { reset: true, studentEmail: sel.studentEmail }
  })
})

/**
 * Admin-Only Delete Problem Statement (Chunked Batch Processing + Audit History)
 * - Allows deletion even when students have already selected it
 * - Removes affected `selections/{uid}` records in safe chunks (< 500 ops/batch)
 * - Marks `users/{uid}.selectionRemovedNotice = true` so affected students see a clear message
 * - Records deletion audit history in `deletionHistory`
 */
exports.adminDeleteProblemStatement = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in first.')
  const adminProfile = await assertAdmin(request.auth.uid)

  const { problemId } = request.data || {}
  if (!problemId || typeof problemId !== 'string') {
    throw new HttpsError('invalid-argument', 'problemId is required.')
  }

  const problemRef = db.collection('problemStatements').doc(problemId)
  const problemSnap = await problemRef.get()
  if (!problemSnap.exists) {
    throw new HttpsError('not-found', 'Problem statement not found.')
  }

  const problemData = problemSnap.data()
  const selectionsSnap = await db
    .collection('selections')
    .where('problemId', '==', problemId)
    .get()

  const affectedDocs = selectionsSnap.docs
  const affectedStudentUids = affectedDocs.map((d) => d.data().studentId || d.id)

  // Process affected selections & user notices in safe chunks (200 students * 2 ops = 400 ops per batch)
  const CHUNK_SIZE = 200
  for (let i = 0; i < affectedDocs.length; i += CHUNK_SIZE) {
    const chunk = affectedDocs.slice(i, i + CHUNK_SIZE)
    const batch = db.batch()
    for (const selDoc of chunk) {
      const studentUid = selDoc.data().studentId || selDoc.id
      batch.delete(selDoc.ref)
      batch.set(
        db.collection('users').doc(studentUid),
        {
          selectionRemovedNotice: true,
          selectionRemovedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      )
    }
    await batch.commit()
  }

  // Final batch: delete the problem statement and write audit history
  const finalBatch = db.batch()
  finalBatch.delete(problemRef)
  const historyRef = db.collection('deletionHistory').doc()
  finalBatch.set(historyRef, {
    deletedProblemTitle: problemData.title || 'Untitled Problem',
    deletedProblemId: problemId,
    adminUid: request.auth.uid,
    adminEmail: adminProfile.email || request.auth.token.email || '',
    affectedStudentCount: affectedStudentUids.length,
    affectedStudentUids,
    deletedAt: admin.firestore.FieldValue.serverTimestamp(),
  })
  await finalBatch.commit()

  return {
    deleted: true,
    deletedProblemTitle: problemData.title,
    affectedStudentCount: affectedStudentUids.length,
  }
})

/**
 * Admin-Only Reset Problem Statement (Resets ALL selections for 1 problem)
 */
exports.adminResetProblemStatement = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in first.')
  await assertAdmin(request.auth.uid)

  const { problemId } = request.data || {}
  if (!problemId || typeof problemId !== 'string') {
    throw new HttpsError('invalid-argument', 'problemId is required.')
  }

  const problemRef = db.collection('problemStatements').doc(problemId)
  const problemSnap = await problemRef.get()
  if (!problemSnap.exists) {
    throw new HttpsError('not-found', 'Problem statement not found.')
  }

  const problemData = problemSnap.data()
  const maxCapacity = Number(problemData.capacity ?? problemData.maxTeams ?? 4)
  const selectionsSnap = await db
    .collection('selections')
    .where('problemId', '==', problemId)
    .get()

  const affectedDocs = selectionsSnap.docs
  const CHUNK_SIZE = 400
  for (let i = 0; i < affectedDocs.length; i += CHUNK_SIZE) {
    const batch = db.batch()
    for (const selDoc of affectedDocs.slice(i, i + CHUNK_SIZE)) {
      batch.delete(selDoc.ref)
    }
    await batch.commit()
  }

  const finalBatch = db.batch()
  finalBatch.update(problemRef, {
    selectedCount: 0,
    selectedTeams: 0,
    selectionCount: 0,
    status: problemData.isManuallyClosed ? 'closed' : 'available',
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  })

  const auditRef = db.collection('auditLogs').doc()
  finalBatch.set(auditRef, {
    studentUid: 'ALL_AFFECTED',
    studentEmail: `${affectedDocs.length} student(s)`,
    previousProblemId: problemId,
    previousProblemTitle: problemData.title || 'Untitled Problem',
    newProblemId: null,
    newProblemTitle: null,
    adminUid: request.auth.uid,
    actionType: 'RESET_PROBLEM',
    reason: `Problem statement reset (${affectedDocs.length} selection(s) cleared)`,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  })

  await finalBatch.commit()

  return {
    reset: true,
    title: problemData.title,
    maxCapacity,
    affectedCount: affectedDocs.length,
  }
})

/**
 * Admin-Only Reset ALL Student Selections (Chunked Batch Processing + Audit Log)
 * - Deletes all active `selections/{uid}` records in chunks
 * - Resets `selectedCount`, `selectedTeams`, `selectionCount` to 0 on all problem statements
 *   while preserving `capacity`/`maxTeams` and `isManuallyClosed`
 * - Preserves all student user accounts and all problem statements
 * - Records `RESET_ALL_SELECTIONS` audit log with Firebase serverTimestamp()
 */
exports.adminResetAllSelections = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in first.')
  const adminProfile = await assertAdmin(request.auth.uid)

  const selectionsSnap = await db.collection('selections').get()
  const affectedDocs = selectionsSnap.docs
  const affectedCount = affectedDocs.length

  const CHUNK_SIZE = 400
  for (let i = 0; i < affectedDocs.length; i += CHUNK_SIZE) {
    const batch = db.batch()
    for (const selDoc of affectedDocs.slice(i, i + CHUNK_SIZE)) {
      batch.delete(selDoc.ref)
    }
    await batch.commit()
  }

  const problemsSnap = await db.collection('problemStatements').get()
  const problemDocs = problemsSnap.docs
  for (let i = 0; i < problemDocs.length; i += CHUNK_SIZE) {
    const batch = db.batch()
    for (const probDoc of problemDocs.slice(i, i + CHUNK_SIZE)) {
      const probData = probDoc.data()
      batch.update(probDoc.ref, {
        selectedCount: 0,
        selectedTeams: 0,
        selectionCount: 0,
        status: probData.isManuallyClosed ? 'closed' : 'available',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      })
    }
    await batch.commit()
  }

  await db.collection('auditLogs').add({
    studentUid: 'ALL_STUDENTS',
    studentEmail: `${affectedCount} student(s)`,
    previousProblemId: 'ALL_PROBLEMS',
    previousProblemTitle: 'All Active Selections',
    newProblemId: null,
    newProblemTitle: null,
    adminUid: request.auth.uid,
    adminEmail: adminProfile.email || request.auth.token.email || '',
    affectedCount,
    actionType: 'RESET_ALL_SELECTIONS',
    reason: 'Reset all student selections',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  })

  return {
    reset: true,
    affectedCount,
    resetProblemsCount: problemDocs.length,
  }
})

/**
 * Admin-Only Delete ALL Problem Statements (Chunked Batch Processing + Audit History)
 * - Deletes all documents in `problemStatements` in safe batches
 * - Removes all active `selections/{uid}` records and marks `selectionRemovedNotice = true`
 * - Preserves all student accounts and profiles
 * - Marks active `csvImports` batches as Deleted
 * - Records deletion activity in `auditLogs` and `deletionHistory`
 */
exports.adminDeleteAllProblems = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in first.')
  const adminProfile = await assertAdmin(request.auth.uid)
  const adminEmail = adminProfile.email || request.auth.token.email || ''

  const selectionsSnap = await db.collection('selections').get()
  const affectedSelDocs = selectionsSnap.docs
  const affectedStudentUids = affectedSelDocs.map((d) => d.data().studentId || d.id)

  const SEL_CHUNK_SIZE = 200
  for (let i = 0; i < affectedSelDocs.length; i += SEL_CHUNK_SIZE) {
    const chunk = affectedSelDocs.slice(i, i + SEL_CHUNK_SIZE)
    const batch = db.batch()
    for (const selDoc of chunk) {
      const studentUid = selDoc.data().studentId || selDoc.id
      batch.delete(selDoc.ref)
      batch.set(
        db.collection('users').doc(studentUid),
        {
          selectionRemovedNotice: true,
          selectionRemovedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      )
    }
    await batch.commit()
  }

  const problemsSnap = await db.collection('problemStatements').get()
  const problemDocs = problemsSnap.docs
  const PROB_CHUNK_SIZE = 400
  for (let i = 0; i < problemDocs.length; i += PROB_CHUNK_SIZE) {
    const chunk = problemDocs.slice(i, i + PROB_CHUNK_SIZE)
    const batch = db.batch()
    for (const probDoc of chunk) {
      batch.delete(probDoc.ref)
    }
    await batch.commit()
  }

  const csvImportsSnap = await db
    .collection('csvImports')
    .where('status', '!=', 'Deleted')
    .get()
  const activeImportDocs = csvImportsSnap.docs
  for (let i = 0; i < activeImportDocs.length; i += PROB_CHUNK_SIZE) {
    const chunk = activeImportDocs.slice(i, i + PROB_CHUNK_SIZE)
    const batch = db.batch()
    for (const impDoc of chunk) {
      batch.update(impDoc.ref, {
        status: 'Deleted',
        deletedAt: admin.firestore.FieldValue.serverTimestamp(),
        deletedByAdminUid: request.auth.uid,
      })
    }
    await batch.commit()
  }

  const finalBatch = db.batch()
  const auditRef = db.collection('auditLogs').doc()
  finalBatch.set(auditRef, {
    studentUid: 'ALL_AFFECTED',
    studentEmail: `${affectedStudentUids.length} student(s)`,
    previousProblemId: 'ALL_PROBLEMS',
    previousProblemTitle: `All Problem Statements (${problemDocs.length})`,
    newProblemId: null,
    newProblemTitle: null,
    adminUid: request.auth.uid,
    adminEmail,
    actionType: 'DELETE_ALL_PROBLEMS',
    deletionType: 'DELETE_ALL_PROBLEMS',
    csvFileName: null,
    importBatchId: null,
    deletedProblemCount: problemDocs.length,
    affectedStudentCount: affectedStudentUids.length,
    reason: `Deleted all ${problemDocs.length} problem statement(s)`,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  })

  const historyRef = db.collection('deletionHistory').doc()
  finalBatch.set(historyRef, {
    deletedProblemTitle: `All Problem Statements (${problemDocs.length})`,
    deletedProblemId: 'ALL_PROBLEMS',
    deletionType: 'DELETE_ALL_PROBLEMS',
    csvFileName: null,
    importBatchId: null,
    deletedProblemCount: problemDocs.length,
    adminUid: request.auth.uid,
    adminEmail,
    affectedStudentCount: affectedStudentUids.length,
    affectedStudentUids,
    deletedAt: admin.firestore.FieldValue.serverTimestamp(),
  })

  await finalBatch.commit()

  return {
    deleted: true,
    deletedProblemCount: problemDocs.length,
    affectedStudentCount: affectedStudentUids.length,
  }
})

/**
 * Admin-Only Delete Problem Statements from a Specific CSV Import Batch
 * - Deletes only `problemStatements` matching `importBatchId`
 * - Removes active `selections/{uid}` for those problem statements only
 * - Preserves unrelated problem statements, CSV imports, and student accounts
 * - Marks `csvImports/{importBatchId}` as Deleted
 * - Records deletion activity in `auditLogs` and `deletionHistory`
 */
exports.adminDeleteCsvImport = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in first.')
  const adminProfile = await assertAdmin(request.auth.uid)
  const adminEmail = adminProfile.email || request.auth.token.email || ''

  const { importBatchId } = request.data || {}
  if (!importBatchId || typeof importBatchId !== 'string') {
    throw new HttpsError('invalid-argument', 'importBatchId is required.')
  }

  const importRef = db.collection('csvImports').doc(importBatchId)
  const importSnap = await importRef.get()
  const csvFileName = importSnap.exists ? importSnap.data().fileName || 'Unknown CSV' : 'Unknown CSV'

  const problemsSnap = await db
    .collection('problemStatements')
    .where('importBatchId', '==', importBatchId)
    .get()
  const problemDocs = problemsSnap.docs
  const problemIds = problemDocs.map((d) => d.id)

  // Fetch selections referencing any of these problemIds (Firestore `in` supports up to 30 items)
  const affectedSelDocs = []
  const IN_LIMIT = 30
  for (let i = 0; i < problemIds.length; i += IN_LIMIT) {
    const idChunk = problemIds.slice(i, i + IN_LIMIT)
    const selSnap = await db
      .collection('selections')
      .where('problemId', 'in', idChunk)
      .get()
    affectedSelDocs.push(...selSnap.docs)
  }

  const affectedStudentUids = affectedSelDocs.map((d) => d.data().studentId || d.id)

  const SEL_CHUNK_SIZE = 200
  for (let i = 0; i < affectedSelDocs.length; i += SEL_CHUNK_SIZE) {
    const chunk = affectedSelDocs.slice(i, i + SEL_CHUNK_SIZE)
    const batch = db.batch()
    for (const selDoc of chunk) {
      const studentUid = selDoc.data().studentId || selDoc.id
      batch.delete(selDoc.ref)
      batch.set(
        db.collection('users').doc(studentUid),
        {
          selectionRemovedNotice: true,
          selectionRemovedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      )
    }
    await batch.commit()
  }

  const PROB_CHUNK_SIZE = 400
  for (let i = 0; i < problemDocs.length; i += PROB_CHUNK_SIZE) {
    const chunk = problemDocs.slice(i, i + PROB_CHUNK_SIZE)
    const batch = db.batch()
    for (const probDoc of chunk) {
      batch.delete(probDoc.ref)
    }
    await batch.commit()
  }

  const finalBatch = db.batch()
  if (importSnap.exists) {
    finalBatch.update(importRef, {
      status: 'Deleted',
      deletedAt: admin.firestore.FieldValue.serverTimestamp(),
      deletedByAdminUid: request.auth.uid,
    })
  }

  const auditRef = db.collection('auditLogs').doc()
  finalBatch.set(auditRef, {
    studentUid: 'ALL_AFFECTED',
    studentEmail: `${affectedStudentUids.length} student(s)`,
    previousProblemId: importBatchId,
    previousProblemTitle: `CSV Import: ${csvFileName}`,
    newProblemId: null,
    newProblemTitle: null,
    adminUid: request.auth.uid,
    adminEmail,
    actionType: 'DELETE_CSV_IMPORT',
    deletionType: 'DELETE_CSV_IMPORT',
    csvFileName,
    importBatchId,
    deletedProblemCount: problemDocs.length,
    affectedStudentCount: affectedStudentUids.length,
    reason: `Removed CSV import "${csvFileName}" (${problemDocs.length} problem(s))`,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  })

  const historyRef = db.collection('deletionHistory').doc()
  finalBatch.set(historyRef, {
    deletedProblemTitle: `CSV Import: ${csvFileName}`,
    deletedProblemId: importBatchId,
    deletionType: 'DELETE_CSV_IMPORT',
    csvFileName,
    importBatchId,
    deletedProblemCount: problemDocs.length,
    adminUid: request.auth.uid,
    adminEmail,
    affectedStudentCount: affectedStudentUids.length,
    affectedStudentUids,
    deletedAt: admin.firestore.FieldValue.serverTimestamp(),
  })

  await finalBatch.commit()

  return {
    deleted: true,
    importBatchId,
    csvFileName,
    deletedProblemCount: problemDocs.length,
    affectedStudentCount: affectedStudentUids.length,
  }
})

/**
 * Admin-Only Toggle Single Problem Statement Visibility (Enable / Disable)
 * - Only active admins can change problem statement status.
 * - Updates `isEnabled` and `isPublished` in Firestore without altering
 *   `selectedCount`, `selectedTeams`, capacity, or existing student selections.
 */
exports.adminToggleProblemVisibility = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in first.')
  await assertAdmin(request.auth.uid)

  const { problemId, isEnabled } = request.data || {}
  if (!problemId || typeof problemId !== 'string') {
    throw new HttpsError('invalid-argument', 'problemId is required.')
  }
  if (typeof isEnabled !== 'boolean') {
    throw new HttpsError('invalid-argument', 'isEnabled must be a boolean.')
  }

  const problemRef = db.collection('problemStatements').doc(problemId)
  const problemSnap = await problemRef.get()
  if (!problemSnap.exists) {
    throw new HttpsError('not-found', 'Problem statement not found.')
  }

  const problemData = problemSnap.data()
  await problemRef.update({
    isEnabled,
    isPublished: isEnabled,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  })

  return {
    success: true,
    problemId,
    title: problemData.title || 'Untitled Problem',
    isEnabled,
  }
})

/**
 * Admin-Only Bulk Enable All / Disable All Problem Statements
 * - Only active admins can change problem statement status.
 * - Uses cursor-paginated batches (<= 400 updates per batch) to stay safely
 *   within Firestore batch limits.
 * - Preserves all existing student selections and selection counts.
 */
exports.adminBulkSetProblemVisibility = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in first.')
  await assertAdmin(request.auth.uid)

  const { isEnabled } = request.data || {}
  if (typeof isEnabled !== 'boolean') {
    throw new HttpsError('invalid-argument', 'isEnabled must be a boolean.')
  }

  const PAGE_SIZE = 400
  let lastDoc = null
  let totalCount = 0
  let updatedCount = 0

  while (true) {
    let pageQuery = db
      .collection('problemStatements')
      .orderBy(admin.firestore.FieldPath.documentId())
      .limit(PAGE_SIZE)

    if (lastDoc) {
      pageQuery = pageQuery.startAfter(lastDoc)
    }

    const snap = await pageQuery.get()
    if (snap.empty) break

    totalCount += snap.docs.length
    const batch = db.batch()
    let batchOps = 0

    for (const docSnap of snap.docs) {
      const data = docSnap.data()
      const currentEnabled = Boolean(data.isEnabled ?? data.isPublished ?? false)
      if (currentEnabled !== isEnabled || data.isEnabled !== isEnabled || data.isPublished !== isEnabled) {
        batch.update(docSnap.ref, {
          isEnabled,
          isPublished: isEnabled,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        })
        batchOps += 1
        if (currentEnabled !== isEnabled) {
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
    isEnabled,
    updatedCount,
    totalCount,
  }
})
