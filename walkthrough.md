# Security Summary

**Reviewed Files**: 28
**Issues Resolved**: 1

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Cross-User Document ID Reservation | `firestore.rules` | 219 | Creating a `userDomainProfiles` doc validated `userId == request.auth.uid`, but did not bind the document ID (`{profileId}`) to `{uid}_{domainSlug}`. | Low | Fixed | Added `profileId == request.auth.uid + '_' + incoming().domainSlug` on `allow create` so a user can only create documents under their own UID prefix. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Gemini API Key | `src/lib/ai-client.ts`, `server.ts`, `vite.config.ts` | `GEMINI_API_KEY` is read exclusively from server `process.env`, never prefixed with `VITE_`, and confirmed absent from built client bundles in `dist/`. |
| API Rate Limiting & Input Bounds | `server.ts` | Express limits JSON bodies to `32kb`, prunes and enforces per-IP rate limits (`30 req/min`), disables `x-powered-by`, and validates domain slugs and text bounds before calling Gemini. |
| Safe Rendering | `src/` | All user answers, questions, and AI feedback render via React text nodes with zero `innerHTML` or `dangerouslySetInnerHTML` usage. |
| User Data Isolation | `firestore.rules` | Default-deny catch-all (`/{document=**}`); `profiles`, `userDomainProfiles`, and `attempts` restrict `get`, `list`, `create`, `update`, and `delete` strictly to `request.auth.uid`. `domains` and `questions` require sign-in and are immutable once created. |

## PoC Verification

### Unbound `userDomainProfiles` Document ID on Create

#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-User Document ID Reservation |
| Impact | Low |
| Affected File | `firestore.rules:219` |
| Test Scenario | User A sends `create` to `/userDomainProfiles/userB_dsa` with `data.userId = "userA"` |

#### How It Was Fixed
Enforced `profileId == request.auth.uid + '_' + incoming().domainSlug` inside the `allow create` rule for `/userDomainProfiles/{profileId}`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | User A attempts `setDoc(doc(db, 'userDomainProfiles', 'userB_dsa'), { userId: 'userA', domainSlug: 'dsa', ... })` | Request enters `match /userDomainProfiles/{profileId}` `allow create` |
| 2 | `firestore.rules:219` evaluates `profileId == request.auth.uid + '_' + incoming().domainSlug` (`'userB_dsa' == 'userA_dsa'`) | Evaluates to `false` |
| 3 | Firestore rejects the write with `PERMISSION_DENIED` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Users can only create `userDomainProfiles` documents whose document ID starts with their own authenticated `request.auth.uid` followed by the domain slug.
