# Development Workflow & Safe Multi-Agent Guidelines

**Project:** Spare Driver  
**Primary Active Project:** `D:\apex-devlabs\SpareDriver-Expo`  
**Claude Inspection Workspace:** `D:\apex-devlabs\SpareDriver-Claude` (READ-ONLY)  
**Original React Native CLI Project:** `D:\apex-devlabs\SpareDriver` (NEVER MODIFIED)  

---

## 1. Project Boundaries & Responsibilities

| Directory | Role | Write Policy |
|---|---|---|
| `D:\apex-devlabs\SpareDriver-Expo` | **Active Source of Truth** | All active development, screen improvements, test execution, and production builds happen here. |
| `D:\apex-devlabs\SpareDriver-Claude` | **Isolated Claude Workspace** | **Read-Only Inspection Only.** Do NOT write, modify, or run destructive Git operations here. Never copy this entire folder over Expo. |
| `D:\apex-devlabs\SpareDriver` | **Legacy CLI Project** | **Strictly Read-Only.** Must never be modified or touched under any circumstances. |

---

## 2. Mandatory Safety Rules

1. **No Destructive Git Commands:** Never execute `git commit`, `git push`, `git reset`, `git clean`, `git stash`, or history rewrites unless explicitly directed by the project owner.
2. **Pre-Change Backups:** Before modifying important application files, create a timestamped backup directory (e.g. `SpareDriver-Expo/_backups/phase_YYYYMMDD_HHMM/`).
   > [!NOTE]
   > The `_backups/` directory is excluded in `tsconfig.json` (`exclude: ["_backups"]`) and `jest.config.js` (`testPathIgnorePatterns: ["/_backups/"]`) to prevent compiler and Jest duplication.
3. **No Unapproved Dependencies:** Do not run `npm install` or `expo install` for new native packages (e.g. `react-native-maps`, `expo-location`) without receiving approval from the project owner.
4. **Credential Protection:** Never hardcode passwords, API keys, tokens, or personal identifiers into source files, tests, terminal logs, or reports.

---

## 3. Verification & Quality Commands

Always run these standard commands in `D:\apex-devlabs\SpareDriver-Expo` to verify project health:

### 3.1 TypeScript Type Checking
```powershell
cd "D:\apex-devlabs\SpareDriver-Expo"
npx tsc --noEmit
```
*Acceptance criterion: 0 errors.*

### 3.2 Jest Test Suite
```powershell
cd "D:\apex-devlabs\SpareDriver-Expo"
npm test
```
*Acceptance criterion: 12/12 suites passing, 209/209 tests passing.*

### 3.3 Running Single Test Suites
```powershell
npx jest __tests__/bookingRequestFlow.test.ts
npx jest __tests__/bookingStateMachine.test.ts
npx jest __tests__/locationUtils.test.ts
```

---

## 4. UI, Theming & Multilingual Standards

### 4.1 Trilingual Completeness
All user-facing strings must have complete translations in **English (`en`)**, **Marathi (`mr`)**, and **Hindi (`hi`)** in `src/i18n/translations.ts`. Never leave non-English keys empty or defaulted to English without an explicit translation.

### 4.2 Light & Dark Theme Support
Every component must consume colors from `useAppTheme()`:
```typescript
const { colors, isDark } = useAppTheme();
```
- Never use hardcoded dark colors (`#000000`, `#1E293B`) on surfaces without checking theme or `colors.textPrimary`.
- Ensure readability in both themes.

---

## 5. Integrating Changes from Claude Workspaces

When reviewing work from `SpareDriver-Claude` to merge into `SpareDriver-Expo`:
1. **Inspect Diffs First:** Use `git diff --no-index` to inspect exact line-by-line differences between files.
2. **Never Blind-Copy:** Do not copy whole directories. Port only vetted, typed logic.
3. **Verify Test Mocks:** Ensure tests use standard, strongly-typed mock signatures and do not hide type mismatches behind `as any`.
4. **Run Verification:** Immediately execute `npx tsc --noEmit` and `npm test` after any integration step.
