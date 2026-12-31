import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  setPersistence,
  browserLocalPersistence,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
} from 'firebase/auth'
import { auth, googleProvider } from '../firebase/config'
import { COLLECTIONS, isValidKluEmail } from '../services/firestoreSchema'
import { getTimestampSortMillis } from '../utils/formatTimestamp'
import {
  subscribeCollection,
  subscribeAuditLogs,
  subscribeProblemStatements,
  subscribeMySelection,
  subscribeMyUserDoc,
  subscribePortalSettings,
  syncSignedInUser,
  selectProblemSecurely,
  adminChangeSelectionSecurely,
  adminResetSelectionSecurely,
  adminResetAllSelectionsSecurely,
  adminResetProblemSecurely,
  adminDeleteProblemSecurely,
  adminDeleteAllProblemsSecurely,
  adminDeleteCsvImportSecurely,
  createProblemInFirestore,
  bulkImportProblemsInFirestore,
  updateProblemInFirestore,
  adminToggleProblemVisibilitySecurely,
  adminBulkSetProblemVisibilitySecurely,
  createAnnouncementInFirestore,
  updateAnnouncementInFirestore,
  deleteAnnouncementInFirestore,
  savePortalSettingsInFirestore,
  seedSampleProblemsToFirestore,
} from '../services/firestoreService'
import { PORTAL_CONFIG } from '../data/mockData'

const DemoContext = createContext(null)

export function getProblemStatus(problem, selectionCount = 0) {
  const isPublished = Boolean(problem.isPublished ?? problem.isEnabled ?? problem.published ?? false)
  if (!isPublished) return 'Disabled'
  if (problem.status === 'closed' || problem.isManuallyClosed) return 'Closed'
  const maxTeams = Number(problem.capacity ?? problem.maxTeams ?? problem.maxCapacity ?? 4)
  const remaining = Math.max(0, maxTeams - selectionCount)
  if (remaining === 0) return 'Closed'
  return 'Available'
}

export function DemoProvider({ children }) {
  const [config, setConfig] = useState(PORTAL_CONFIG)
  const [problemStatements, setProblemStatements] = useState([])
  const [users, setUsers] = useState([])
  const [selections, setSelections] = useState([])
  const [auditLogs, setAuditLogs] = useState([])
  const [deletionHistory, setDeletionHistory] = useState([])
  const [csvImports, setCsvImports] = useState([])
  const [announcements, setAnnouncements] = useState([])

  const [currentUser, setCurrentUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  const [dataLoading, setDataLoading] = useState(false)
  const [firestoreError, setFirestoreError] = useState(null)
  const [toasts, setToasts] = useState([])
  const [isProcessing, setIsProcessing] = useState(false)

  const addToast = useCallback((message, type = 'info', title = '') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setToasts((prev) => [...prev, { id, message, type, title }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 5000)
  }, [])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // 1) Listen to Firebase Authentication state & handle redirect fallback result
  useEffect(() => {
    let active = true
    let redirectSettled = false
    let latestFbUser = undefined

    setPersistence(auth, browserLocalPersistence).catch(() => {})

    getRedirectResult(auth)
      .then(async (result) => {
        if (!active || !result?.user) return
        try {
          const profile = await syncSignedInUser(result.user)
          if (active) {
            setCurrentUser(profile)
            addToast(`Signed in as ${profile.email}`, 'success', 'Welcome to HackPortal')
          }
        } catch (err) {
          await signOut(auth).catch(() => {})
          if (active) {
            setCurrentUser(null)
            addToast(
              err.message || 'Access denied. Please sign in using your official KLU college email ID.',
              'error',
              'Access Denied'
            )
          }
        }
      })
      .catch((err) => {
        if (active && err?.code !== 'auth/popup-closed-by-user' && err?.code !== 'auth/cancelled-popup-request') {
          addToast(err?.message || 'Google Sign-In failed.', 'error', 'Login Failed')
        }
      })
      .finally(() => {
        redirectSettled = true
        if (active && latestFbUser === null) {
          setAuthReady(true)
        }
      })

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      latestFbUser = fbUser
      if (!fbUser) {
        if (active) {
          setCurrentUser(null)
          if (redirectSettled) setAuthReady(true)
        }
        return
      }
      try {
        const profile = await syncSignedInUser(fbUser)
        if (active) {
          setCurrentUser(profile)
          setFirestoreError(null)
        }
      } catch (err) {
        console.error('User sync error:', err)
        await signOut(auth).catch(() => {})
        if (active) {
          setCurrentUser(null)
          setFirestoreError(err.message)
          addToast(err?.message || 'Unable to complete sign-in.', 'error', 'Sign-In Error')
        }
      } finally {
        if (active) setAuthReady(true)
      }
    })
    return () => {
      active = false
      unsub()
    }
  }, [addToast])

  // 2) Real-time Firestore listeners (role-aware so students only read isPublished == true!)
  useEffect(() => {
    if (!authReady || !currentUser) {
      setProblemStatements([])
      setSelections([])
      setUsers([])
      setDataLoading(false)
      return
    }

    const isAdmin = currentUser.role === 'admin'
    setDataLoading(true)
    let problemsReady = false
    let selectionsReady = false
    let usersReady = !isAdmin

    const markReady = () => {
      if (problemsReady && selectionsReady && usersReady) {
        setDataLoading(false)
      }
    }

    const handleFsError = (err) => {
      console.error('Firestore listener error:', err)
      setDataLoading(false)
      if (err?.code === 'permission-denied') {
        setFirestoreError('Firestore permission denied. Publish the Security Rules from firestore.rules.')
      } else {
        setFirestoreError(err?.message || 'Unable to connect to Cloud Firestore.')
      }
    }

    const unsubProblems = subscribeProblemStatements({
      isAdmin,
      onData: (items) => {
        setProblemStatements(items)
        setFirestoreError(null)
        problemsReady = true
        markReady()
      },
      onError: handleFsError,
    })

    const unsubSelections = isAdmin
      ? subscribeCollection(
          COLLECTIONS.SELECTIONS,
          (items) => {
            setSelections(items)
            selectionsReady = true
            markReady()
          },
          handleFsError
        )
      : subscribeMySelection(
          currentUser.uid,
          (items) => {
            setSelections(items)
            selectionsReady = true
            markReady()
          },
          handleFsError
        )

    const unsubUsers = isAdmin
      ? subscribeCollection(
          COLLECTIONS.USERS,
          (items) => {
            setUsers(items)
            usersReady = true
            markReady()
          },
          handleFsError
        )
      : () => {}
    const unsubMyUser = !isAdmin
      ? subscribeMyUserDoc(
          currentUser.uid,
          (updatedProfile) => {
            setCurrentUser((prev) => (prev ? { ...prev, ...updatedProfile } : updatedProfile))
          },
          handleFsError
        )
      : () => {}
    const unsubAuditLogs = isAdmin
      ? subscribeAuditLogs(
          (items) => {
            const sorted = [...items]
              .sort((a, b) => {
                const aMillis = a.createdAt ? getTimestampSortMillis(a.createdAt) : Number.MAX_SAFE_INTEGER
                const bMillis = b.createdAt ? getTimestampSortMillis(b.createdAt) : Number.MAX_SAFE_INTEGER
                return bMillis - aMillis
              })
              .slice(0, 5)
            setAuditLogs(sorted)
          },
          handleFsError
        )
      : () => {}
    const unsubDeletionHistory = isAdmin
      ? subscribeCollection(
          COLLECTIONS.DELETION_HISTORY,
          (items) => {
            const sorted = [...items].sort(
              (a, b) =>
                getTimestampSortMillis(b.deletedAt ?? b.timestampText) -
                getTimestampSortMillis(a.deletedAt ?? a.timestampText)
            )
            setDeletionHistory(sorted)
          },
          handleFsError
        )
      : () => {}
    const unsubCsvImports = isAdmin
      ? subscribeCollection(
          COLLECTIONS.CSV_IMPORTS,
          (items) => {
            const sorted = [...items].sort(
              (a, b) => getTimestampSortMillis(b.importedAt) - getTimestampSortMillis(a.importedAt)
            )
            setCsvImports(sorted)
          },
          handleFsError
        )
      : () => {}
    const unsubSettings = subscribePortalSettings((remote) => {
      setConfig((prev) => ({ ...prev, ...remote }))
    })

    return () => {
      unsubProblems()
      unsubSelections()
      unsubUsers()
      unsubMyUser()
      unsubAuditLogs()
      unsubDeletionHistory()
      unsubCsvImports()
      unsubSettings()
    }
  }, [authReady, currentUser?.uid, currentUser?.role])

  // Normalize & enrich problemStatements from Firestore
  const enrichedProblems = useMemo(() => {
    const isAdmin = currentUser?.role === 'admin'
    return problemStatements.map((problem) => {
      const matchedSelections = selections.filter((s) => s.problemId === problem.id)
      const maxTeams = Number(problem.capacity ?? problem.maxTeams ?? problem.maxCapacity ?? 4)
      // For Admin (who subscribes to all `selections`), use actual `selections` count as source of truth
      const selectionCount = isAdmin
        ? matchedSelections.length
        : Number(problem.selectedCount ?? problem.selectedTeams ?? problem.selectionCount ?? 0)
      const availableSlots = Math.max(0, maxTeams - selectionCount)
      const isPublished = Boolean(problem.isPublished ?? problem.isEnabled ?? problem.published ?? false)
      const description = problem.description ?? problem.shortDescription ?? ''
      const status = getProblemStatus(problem, selectionCount)

      return {
        ...problem,
        description,
        shortDescription: description,
        capacity: maxTeams,
        maxTeams,
        maxCapacity: maxTeams,
        selectedCount: selectionCount,
        selectedTeams: selectionCount,
        selectionCount,
        availableSlots,
        isEnabled: isPublished,
        isPublished,
        published: isPublished,
        status,
        selectedStudents: matchedSelections,
      }
    })
  }, [problemStatements, selections, currentUser?.role])

  // Current student's selection
  const mySelection = useMemo(() => {
    if (!currentUser || currentUser.role !== 'student') return null
    return selections.find((s) => s.studentId === currentUser.uid || s.id === currentUser.uid) || null
  }, [currentUser, selections])

  const mySelectedProblem = useMemo(() => {
    if (!mySelection) return null
    return (
      enrichedProblems.find((p) => p.id === mySelection.problemId) || {
        id: mySelection.problemId,
        title: mySelection.problemTitle || 'Selected Problem Statement',
        description: mySelection.problemDescription || 'Your confirmed selection is recorded.',
        shortDescription: mySelection.problemDescription || 'Your confirmed selection is recorded.',
        submissionUrl: mySelection.submissionUrl || config.defaultSubmissionUrl,
      }
    )
  }, [mySelection, enrichedProblems, config.defaultSubmissionUrl])

  // Student Google Sign-In (Popup primary on all devices; Redirect fallback only if popup is blocked)
  const loginWithGoogle = useCallback(async () => {
    setIsProcessing(true)
    try {
      const cred = await signInWithPopup(auth, googleProvider)
      const fbUser = cred.user
      const email = (fbUser.email || '').toLowerCase()

      // First check existing profile (preserves admin accounts)
      const profile = await syncSignedInUser(fbUser)

      if (profile.role === 'admin' && profile.isActive) {
        setCurrentUser(profile)
        addToast('Signed in to HackPortal Admin Portal.', 'success', 'Admin Access Granted')
        return { success: true, user: profile, redirectTo: '/admin' }
      }

      if (!fbUser.emailVerified || !isValidKluEmail(email)) {
        await signOut(auth)
        const msg = 'Access denied. Please sign in using your official KLU college email ID.'
        addToast(msg, 'error', 'Access Denied')
        return { success: false, error: msg }
      }

      setCurrentUser(profile)
      addToast(`Signed in as ${profile.email}`, 'success', 'Welcome to HackPortal')
      return { success: true, user: profile, redirectTo: '/problems' }
    } catch (err) {
      if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request') {
        // User cancelled Google picker — return silently without error
        return { cancelled: true }
      }
      if (err?.code === 'auth/popup-blocked') {
        await signInWithRedirect(auth, googleProvider)
        return { redirected: true }
      }
      await signOut(auth).catch(() => {})
      console.error('Google Sign-In error:', err)
      if (err?.message?.includes('Access denied')) {
        addToast(err.message, 'error', 'Access Denied')
        return { success: false, error: err.message }
      }
      const msg =
        err?.code === 'auth/unauthorized-domain'
          ? 'This domain is not authorized for Google Sign-In. Add it in Firebase Console → Authentication → Settings → Authorized domains.'
          : err?.message || 'Google Sign-In failed. Please try again.'
      addToast(msg, 'error', 'Sign-In Error')
      return { success: false, error: msg }
    } finally {
      setIsProcessing(false)
    }
  }, [addToast])

  // Student Login (legacy email/password helper retained internally if needed)
  const loginStudent = useCallback(
    async (email, password) => {
      const normalized = email.trim().toLowerCase()
      if (!isValidKluEmail(normalized)) {
        const msg = `Only official KLU emails ending in ${config.allowedEmailDomain} are allowed.`
        addToast(msg, 'error', 'Invalid Email Domain')
        return { success: false, error: msg }
      }

      setIsProcessing(true)
      try {
        const cred = await signInWithEmailAndPassword(auth, normalized, password)
        const profile = await syncSignedInUser(cred.user)
        if (profile.role === 'admin') {
          await signOut(auth)
          const msg = 'Administrators must sign in through the Admin Portal.'
          addToast(msg, 'warning', 'Use Admin Portal')
          return { success: false, error: msg }
        }
        setCurrentUser(profile)
        addToast(`Signed in as ${profile.email}`, 'success', 'Welcome to HackPortal')
        return { success: true, user: profile }
      } catch (err) {
        const friendly =
          err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found'
            ? 'Invalid email or password. Make sure this @klu.ac.in user exists in Firebase Authentication.'
            : err.message
        addToast(friendly, 'error', 'Login Failed')
        return { success: false, error: friendly }
      } finally {
        setIsProcessing(false)
      }
    },
    [config.allowedEmailDomain, addToast]
  )

  // Admin Login
  const loginAdmin = useCallback(
    async (email, password) => {
      const normalized = email.trim().toLowerCase()
      setIsProcessing(true)
      try {
        const cred = await signInWithEmailAndPassword(auth, normalized, password)
        const profile = await syncSignedInUser(cred.user)
        if (profile?.role !== 'admin') {
          await signOut(auth)
          const msg = 'Access denied: This account does not have administrator privileges in Firestore.'
          addToast(msg, 'error', 'Unauthorized')
          return { success: false, error: msg }
        }
        setCurrentUser(profile)
        addToast('Signed in to HackPortal Admin Portal.', 'success', 'Admin Access Granted')
        return { success: true, user: profile }
      } catch (err) {
        const friendly =
          err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found'
            ? 'Invalid administrator credentials.'
            : err.message
        addToast(friendly, 'error', 'Admin Login Failed')
        return { success: false, error: friendly }
      } finally {
        setIsProcessing(false)
      }
    },
    [addToast]
  )

  const resetPassword = useCallback(
    async (email) => {
      const normalized = email.trim().toLowerCase()
      await sendPasswordResetEmail(auth, normalized)
      addToast(`Password reset email sent to ${normalized}.`, 'success', 'Email Sent')
    },
    [addToast]
  )

  const logout = useCallback(async () => {
    await signOut(auth)
    setCurrentUser(null)
    addToast('You have been logged out securely.', 'info', 'Logged Out')
  }, [addToast])

  // Secure Selection (Cloud Function + Atomic Transaction fallback)
  const selectProblemStatement = useCallback(
    async (problemDocId) => {
      if (!currentUser || currentUser.role !== 'student') {
        addToast('Please sign in with your @klu.ac.in email first.', 'error', 'Login Required')
        return { success: false }
      }

      setIsProcessing(true)
      try {
        const result = await selectProblemSecurely({
          problemDocId,
          user: currentUser,
        })
        addToast(
          result.remainingAfter === 0
            ? `Confirmed "${result.title}". Final slot taken — this problem is now CLOSED.`
            : `Confirmed "${result.title}"! ${result.remainingAfter} slot(s) remaining.`,
          'success',
          'Selection Confirmed'
        )
        return { success: true }
      } catch (err) {
        addToast(err.message || 'Could not complete selection.', 'error', 'Selection Rejected')
        return { success: false }
      } finally {
        setIsProcessing(false)
      }
    },
    [currentUser, addToast]
  )

  // Admin-Only: Change a student's selected problem statement
  const adminChangeSelection = useCallback(
    async ({ studentUid, newProblemId, reason }) => {
      if (currentUser?.role !== 'admin') {
        addToast('Only administrators can change student selections.', 'error', 'Unauthorized')
        return { success: false }
      }
      setIsProcessing(true)
      try {
        const res = await adminChangeSelectionSecurely({
          studentUid,
          newProblemId,
          reason,
          adminUid: currentUser.uid,
        })
        addToast(`Changed selection to "${res.newProblemTitle}".`, 'success', 'Selection Changed')
        return { success: true }
      } catch (err) {
        addToast(err.message || 'Could not change selection.', 'error', 'Change Failed')
        return { success: false }
      } finally {
        setIsProcessing(false)
      }
    },
    [currentUser, addToast]
  )

  // Admin-Only: Reset a student's selection
  const adminResetSelection = useCallback(
    async ({ studentUid, reason }) => {
      if (currentUser?.role !== 'admin') {
        addToast('Only administrators can reset student selections.', 'error', 'Unauthorized')
        return { success: false }
      }
      setIsProcessing(true)
      try {
        const res = await adminResetSelectionSecurely({
          studentUid,
          reason,
          adminUid: currentUser.uid,
        })
        addToast(
          `Reset selection for ${res.studentEmail}. They can now select another problem statement.`,
          'success',
          'Selection Reset'
        )
        return { success: true }
      } catch (err) {
        addToast(err.message || 'Could not reset selection.', 'error', 'Reset Failed')
        return { success: false }
      } finally {
        setIsProcessing(false)
      }
    },
    [currentUser, addToast]
  )

  // Admin-Only: Reset ALL student selections across the portal
  const adminResetAllSelections = useCallback(async () => {
    if (currentUser?.role !== 'admin') {
      const msg = 'Only administrators can reset all student selections.'
      addToast(msg, 'error', 'Unauthorized')
      return { success: false, error: msg }
    }
    if (isProcessing) {
      return { success: false, error: 'A reset operation is already in progress.' }
    }
    setIsProcessing(true)
    try {
      const res = await adminResetAllSelectionsSecurely({
        adminUser: currentUser,
      })
      addToast(
        `Reset ${res.affectedCount} active student selection(s). All registered students are now Not Selected.`,
        'success',
        'All Selections Reset'
      )
      return { success: true, ...res }
    } catch (err) {
      const msg = err?.message || 'Could not reset all student selections.'
      addToast(msg, 'error', 'Reset Failed')
      return { success: false, error: msg }
    } finally {
      setIsProcessing(false)
    }
  }, [currentUser, isProcessing, addToast])

  // Admin: Upload new problem statement (ALWAYS defaults to isPublished: false / DISABLED)
  const addProblemStatement = useCallback(
    async (payload) => {
      if (currentUser?.role !== 'admin') {
        addToast('Only administrators can upload problem statements.', 'error', 'Unauthorized')
        return { success: false }
      }

      const cleanTitle = (payload.title || '').trim()
      if (!cleanTitle) {
        addToast('Problem statement title is required.', 'warning', 'Missing Title')
        return { success: false }
      }
      if (problemStatements.some((p) => p.title.toLowerCase() === cleanTitle.toLowerCase())) {
        addToast('A problem statement with this title already exists.', 'error', 'Duplicate Title')
        return { success: false }
      }

      try {
        await createProblemInFirestore(payload)
        addToast(
          `Uploaded "${cleanTitle}" (currently DISABLED). Click Enable when you are ready for students to see it.`,
          'success',
          'Problem Uploaded'
        )
        return { success: true }
      } catch (err) {
        addToast(err.message, 'error', 'Firestore Error')
        return { success: false }
      }
    },
    [currentUser, problemStatements, addToast]
  )

  // Admin: Bulk-import problem statements from validated CSV rows (ALWAYS defaults to isPublished: false / DISABLED)
  const importProblemStatementsFromCsv = useCallback(
    async (validRows, fileName, onProgress) => {
      if (currentUser?.role !== 'admin') {
        addToast('Only administrators can import problem statements.', 'error', 'Unauthorized')
        return { success: false, total: 0, succeededCount: 0, failedRows: [] }
      }
      if (!Array.isArray(validRows) || validRows.length === 0) {
        addToast('No valid problem statements to import.', 'warning', 'Nothing to Import')
        return { success: false, total: 0, succeededCount: 0, failedRows: [] }
      }

      setIsProcessing(true)
      try {
        const result = await bulkImportProblemsInFirestore(validRows, {
          fileName: fileName || 'imported.csv',
          defaultCapacity: config.defaultMaxCapacity || 4,
          adminUser: currentUser,
          onProgress,
        })

        if (result.succeededCount > 0 && result.failedRows.length === 0) {
          addToast(
            `Successfully imported ${result.succeededCount} problem statement${result.succeededCount === 1 ? '' : 's'} (disabled by default).`,
            'success',
            'CSV Import Complete'
          )
        } else if (result.succeededCount > 0 && result.failedRows.length > 0) {
          addToast(
            `Imported ${result.succeededCount} of ${result.total} problem statements. ${result.failedRows.length} row(s) failed.`,
            'warning',
            'Partial Import'
          )
        } else {
          addToast('Failed to import problem statements. Please check the errors below.', 'error', 'Import Failed')
        }

        return {
          success: result.succeededCount > 0,
          ...result,
        }
      } catch (err) {
        addToast(err.message || 'CSV import failed.', 'error', 'Firestore Error')
        return {
          success: false,
          total: validRows.length,
          succeededCount: 0,
          failedRows: [{ rowNumber: '-', title: 'Import Batch', error: err.message || 'Unknown error' }],
        }
      } finally {
        setIsProcessing(false)
      }
    },
    [currentUser, config.defaultMaxCapacity, addToast]
  )

  // Admin-Only: Delete ALL Problem Statements
  const deleteAllProblemStatements = useCallback(async () => {
    if (currentUser?.role !== 'admin') {
      addToast('Only administrators can delete all problem statements.', 'error', 'Unauthorized')
      return { success: false }
    }
    setIsProcessing(true)
    try {
      const res = await adminDeleteAllProblemsSecurely({ adminUser: currentUser })
      addToast(
        `Deleted all ${res.deletedProblemCount} problem statement(s) and reset ${res.affectedStudentCount} student selection(s).`,
        'success',
        'All Problem Statements Deleted'
      )
      return { success: true, ...res }
    } catch (err) {
      addToast(err.message || 'Could not delete all problem statements.', 'error', 'Delete Failed')
      return { success: false, error: err.message }
    } finally {
      setIsProcessing(false)
    }
  }, [currentUser, addToast])

  // Admin-Only: Remove a specific Imported CSV batch
  const deleteCsvImportBatch = useCallback(
    async (importBatchId) => {
      if (currentUser?.role !== 'admin') {
        addToast('Only administrators can remove imported CSV batches.', 'error', 'Unauthorized')
        return { success: false }
      }
      setIsProcessing(true)
      try {
        const res = await adminDeleteCsvImportSecurely({
          importBatchId,
          adminUser: currentUser,
        })
        addToast(
          `Removed CSV "${res.csvFileName}" (${res.deletedProblemCount} problem statement(s) deleted, ${res.affectedStudentCount} student selection(s) reset).`,
          'success',
          'CSV Import Removed'
        )
        return { success: true, ...res }
      } catch (err) {
        addToast(err.message || 'Could not remove imported CSV.', 'error', 'Delete Failed')
        return { success: false, error: err.message }
      } finally {
        setIsProcessing(false)
      }
    },
    [currentUser, addToast]
  )

  // Admin: Update problem statement fields
  const updateProblemStatement = useCallback(
    async (internalId, updates) => {
      if (currentUser?.role !== 'admin') {
        addToast('Only administrators can modify problem statements.', 'error', 'Unauthorized')
        return { success: false }
      }

      const target = enrichedProblems.find((p) => p.id === internalId)
      const currentSelectionsCount = target?.selectionCount || 0
      const nextMax = updates.maxTeams ?? updates.maxCapacity
      if (nextMax !== undefined && Number(nextMax) < currentSelectionsCount) {
        addToast(
          `Cannot set capacity to ${nextMax} because ${currentSelectionsCount} team(s) have already selected "${target?.title}".`,
          'error',
          'Safeguard Triggered'
        )
        return { success: false }
      }

      try {
        await updateProblemInFirestore(internalId, updates)
        addToast(`Updated "${updates.title || target?.title || 'problem statement'}".`, 'success', 'Changes Saved')
        return { success: true }
      } catch (err) {
        addToast(err.message, 'error', 'Firestore Error')
        return { success: false }
      }
    },
    [currentUser, enrichedProblems, addToast]
  )

  // Admin: Enable / Disable visibility (does NOT delete existing selections!)
  const toggleProblemVisibility = useCallback(
    async (internalId, nextPublished) => {
      if (currentUser?.role !== 'admin') {
        addToast('Only administrators can change visibility.', 'error', 'Unauthorized')
        return { success: false }
      }
      const target = enrichedProblems.find((p) => p.id === internalId)
      const nextVal = Boolean(nextPublished)
      try {
        await adminToggleProblemVisibilitySecurely({
          problemDocId: internalId,
          isEnabled: nextVal,
        })
        addToast(
          nextVal
            ? `"${target?.title || 'Problem statement'}" is now ENABLED and visible to students.`
            : `"${target?.title || 'Problem statement'}" is now DISABLED and hidden from students. Existing selections were preserved.`,
          'success',
          nextVal ? 'Problem Enabled' : 'Problem Disabled'
        )
        return { success: true }
      } catch (err) {
        addToast(err.message || 'Could not update problem statement status.', 'error', 'Update Failed')
        return { success: false }
      }
    },
    [currentUser, enrichedProblems, addToast]
  )

  // Admin: Bulk Enable All / Disable All problem statements (paginated batches, preserves selections)
  const bulkSetProblemVisibility = useCallback(
    async (nextEnabled) => {
      if (currentUser?.role !== 'admin') {
        addToast('Only administrators can change visibility.', 'error', 'Unauthorized')
        return { success: false }
      }
      const nextVal = Boolean(nextEnabled)
      setIsProcessing(true)
      try {
        const res = await adminBulkSetProblemVisibilitySecurely({ isEnabled: nextVal })
        const affected = res?.updatedCount ?? res?.totalCount ?? 0
        addToast(
          nextVal
            ? `Enabled ${affected} problem statement(s). All problem statements are now visible in the Student Portal.`
            : `Disabled ${affected} problem statement(s). All problem statements are now hidden from the Student Portal. Existing selections were preserved.`,
          'success',
          nextVal ? 'All Problems Enabled' : 'All Problems Disabled'
        )
        return { success: true, ...res }
      } catch (err) {
        addToast(err.message || 'Bulk visibility update failed.', 'error', 'Bulk Update Failed')
        return { success: false, error: err.message }
      } finally {
        setIsProcessing(false)
      }
    },
    [currentUser, addToast]
  )

  // Admin-Only: Reset ALL selections for a problem statement (Selected -> 0, Available -> Max Capacity)
  const resetProblemStatement = useCallback(
    async (internalId) => {
      if (currentUser?.role !== 'admin') {
        addToast('Only administrators can reset problem statements.', 'error', 'Unauthorized')
        return { success: false }
      }
      setIsProcessing(true)
      try {
        const res = await adminResetProblemSecurely({
          problemDocId: internalId,
          adminUser: currentUser,
        })
        addToast(
          `Reset "${res.title}" — ${res.affectedCount} selection(s) cleared. Available slots restored to ${res.maxCapacity}.`,
          'success',
          'Problem Statement Reset'
        )
        return { success: true }
      } catch (err) {
        addToast(err.message || 'Could not reset problem statement.', 'error', 'Reset Failed')
        return { success: false }
      } finally {
        setIsProcessing(false)
      }
    },
    [currentUser, addToast]
  )

  // Admin: Delete problem statement (allowed even when students have selected it!)
  const deleteProblemStatement = useCallback(
    async (internalId) => {
      if (currentUser?.role !== 'admin') {
        addToast('Only administrators can delete problem statements.', 'error', 'Unauthorized')
        return { success: false }
      }

      setIsProcessing(true)
      try {
        const res = await adminDeleteProblemSecurely({
          problemDocId: internalId,
          adminUser: currentUser,
        })
        addToast(
          res.affectedStudentCount > 0
            ? `Deleted "${res.deletedProblemTitle}" and released ${res.affectedStudentCount} student selection(s).`
            : `Deleted "${res.deletedProblemTitle}" from Firestore.`,
          'success',
          'Problem Deleted'
        )
        return { success: true }
      } catch (err) {
        addToast(err.message || 'Could not delete problem statement.', 'error', 'Delete Failed')
        return { success: false }
      } finally {
        setIsProcessing(false)
      }
    },
    [currentUser, addToast]
  )

  const addAnnouncement = useCallback(
    async (payload) => {
      try {
        await createAnnouncementInFirestore(payload)
        addToast('Announcement saved to Cloud Firestore.', 'success', 'Saved')
      } catch (err) {
        addToast(err.message, 'error', 'Firestore Error')
      }
    },
    [addToast]
  )

  const updateAnnouncement = useCallback(
    async (id, updates) => {
      try {
        await updateAnnouncementInFirestore(id, updates)
        addToast('Announcement updated.', 'success', 'Saved')
      } catch (err) {
        addToast(err.message, 'error', 'Firestore Error')
      }
    },
    [addToast]
  )

  const deleteAnnouncement = useCallback(
    async (id) => {
      try {
        await deleteAnnouncementInFirestore(id)
        addToast('Announcement deleted.', 'info', 'Removed')
      } catch (err) {
        addToast(err.message, 'error', 'Firestore Error')
      }
    },
    [addToast]
  )

  const updateConfig = useCallback(
    async (updates) => {
      try {
        await savePortalSettingsInFirestore(updates)
        setConfig((prev) => ({ ...prev, ...updates }))
        addToast('Portal settings saved to Cloud Firestore.', 'success', 'Settings Updated')
      } catch (err) {
        addToast(err.message, 'error', 'Firestore Error')
      }
    },
    [addToast]
  )

  const seedSampleProblems = useCallback(async () => {
    setIsProcessing(true)
    try {
      const res = await seedSampleProblemsToFirestore()
      addToast(res.message, res.seeded > 0 ? 'success' : 'info', 'Firestore Seed')
      return res
    } catch (err) {
      addToast(err.message, 'error', 'Seed Failed')
      return { seeded: 0 }
    } finally {
      setIsProcessing(false)
    }
  }, [addToast])

  const stats = useMemo(() => {
    const enabledProblems = enrichedProblems.filter((p) => p.isPublished)
    const availableProblems = enabledProblems.filter((p) => p.status === 'Available').length
    const closedProblems = enabledProblems.filter((p) => p.status === 'Closed').length
    const totalCapacity = enabledProblems.reduce((sum, p) => sum + p.maxTeams, 0)
    const totalSelections = selections.length

    return {
      totalProblemStatements: enrichedProblems.length,
      publishedCount: enabledProblems.length,
      availableProblems,
      closedProblems,
      totalStudents: users.filter((u) => u.role === 'student').length,
      totalSelections,
      totalCapacity,
      availableSlots: Math.max(0, totalCapacity - totalSelections),
    }
  }, [enrichedProblems, users, selections.length])

  const value = {
    config,
    users,
    problemStatements: enrichedProblems,
    selections,
    auditLogs,
    deletionHistory,
    csvImports,
    announcements,
    publishedAnnouncements: announcements.filter((a) => a.published),
    currentUser,
    authReady,
    dataLoading,
    firestoreError,
    mySelection,
    mySelectedProblem,
    stats,
    toasts,
    isProcessing,
    addToast,
    removeToast,
    loginWithGoogle,
    loginStudent,
    loginAdmin,
    resetPassword,
    logout,
    selectProblemStatement,
    adminChangeSelection,
    adminResetSelection,
    adminResetAllSelections,
    resetProblemStatement,
    addProblemStatement,
    importProblemStatementsFromCsv,
    deleteAllProblemStatements,
    deleteCsvImportBatch,
    updateProblemStatement,
    toggleProblemVisibility,
    bulkSetProblemVisibility,
    deleteProblemStatement,
    addAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    updateConfig,
    seedSampleProblems,
  }

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}

export function useDemo() {
  const ctx = useContext(DemoContext)
  if (!ctx) throw new Error('useDemo must be used inside DemoProvider')
  return ctx
}
