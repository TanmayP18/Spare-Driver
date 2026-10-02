# Spare Driver Design System

**Status:** APPROVED DESIGN SYSTEM BASELINE
**Source of Truth:** SRS_v1.1
**Implementation Status:** Not Started (Pre-Figma)

---

## 1. Core Design Principles

**"Trust through transparency, not decoration."**
Every visual claim in Spare Driver must correspond directly to actual data or business rules defined in the SRS. Design should never mislead the user. Ratings, verification badges, and recommendations are based purely on platform data, not marketing decoration.

## 2. Brand Identity & Color Palette

The brand language communicates reliability, security, and professionalism.

*   **Primary Color (Trust Blue - `#1E3A8A` to `#2563EB`):** Signals security and dependability. Used for primary buttons, active tabs, and primary actions.
*   **Secondary Color (Marketplace Gold - `#F59E0B`):** Represents ratings, XP, achievements, and AI recommendations. *Note: Gold must never be used to imply that a higher-priced driver is inherently better.*
*   **Background Colors:**
    *   App Background: Off-White (`#F8FAFC`) to create depth.
    *   Surface/Cards: Pure White (`#FFFFFF`).

## 3. Typography Hierarchy

Highly legible, system-native Sans-Serif (e.g., San Francisco, Roboto, or Inter).
*   **H1 (24pt Bold):** Screen titles.
*   **H2 (18pt Semi-Bold):** Card titles, User Names.
*   **Body (14pt Regular):** General descriptions, review text.
*   **Caption (12pt Medium):** Timestamps, secondary labels, indicative rate labels.

## 4. Spacing System & Border Radius

*   **Spacing (8-Point Grid):** Layouts scale strictly in multiples of 8 (4, 8, 16, 24, 32, 48) for predictable visual rhythm.
*   **Border Radius (`12px`):** Soft, modern corners applied universally to cards, buttons, and inputs to balance professionalism with approachability.

## 5. UI Components

### Buttons
*   **Primary:** Solid Trust Blue background, white text.
*   **Secondary:** Transparent background, Trust Blue outline and text.
*   **Danger:** Muted Red background (`#EF4444`).

### Input Fields
*   Outlined inputs with a subtle gray border. Focus state shifts the border to Trust Blue. Clear labeling ensures accurate trip requirement entries.

### Generic Cards
*   Pure white surface with a 12px radius and a very subtle drop shadow to lift it off the `#F8FAFC` background.

### Driver Cards (Discovery)
*   **Visual Priority:** Name → Verification Badge → Rating → Experience → Rate → Availability.
*   *Note:* The detailed XP/Reputation score is kept off the summary card to avoid clutter; it becomes prominent when viewing the full Driver Profile.

### Rating Component
*   Compact Gold star icon paired with the numeric rating and total reviews (e.g., "⭐ 4.8 (120)").

### Verification Badge
*   A blue or gold shield/checkmark next to the driver's name. 
*   *Crucial Designation:* This badge signifies *only* that the V1 platform verification process (DL and Gov ID admin review) is complete. It does not imply guaranteed physical safety or external professional certification.

### Booking Status Badges
*   Colored pill containers with bold text identifying the state machine status:
    *   `Requested`: Purple
    *   `Accepted` / `In Progress`: Green
    *   `Completed`: Gray or Subtle Green
    *   `Cancelled`: Red

### XP / Reputation
*   Progress bars or circular rings visualising the 0-100 reputation score and XP tiers. Prominently displayed on the Driver Dashboard and the full Driver Profile.

### Bottom Navigation
*   Icon-driven bar. Inactive icons are muted gray. Active icons are tinted Trust Blue with increased font weight.

---

## 6. App States

### Empty States
*   Friendly illustration/icon, clear title (e.g., "No drivers available"), and a primary CTA guiding the user to adjust their search or take the next logical action.

### Loading States
*   **Skeleton Loading:** The preferred pattern for data fetching (showing gray placeholders mapping the final layout). *Implementation note: The specific animation library (e.g., Reanimated vs. Animated API) remains flexible.*

### Error States
*   **Inline Errors:** Red text directly under input fields for form validation.
*   **Toast Notifications:** Non-intrusive bottom popups for transient network drops or minor warnings.
*   **Full-Screen Errors:** Blocking screens used for catastrophic failures (e.g., complete network loss during a transaction) with a clear "Retry" button.

### Success States
*   Clear visual feedback (e.g., green checkmark overlays or success modals) ensuring the user knows their action (like sending a Booking Request) successfully hit the backend state machine.

---

## 7. React Native Implementation Mapping

*Conceptual guide for developers referencing this document:*
*   **Colors/Typography:** Will be passed via a global Theme Provider/Context. Native `<Text>` elements should be wrapped in custom typography components.
*   **Layout:** Strictly relies on Flexbox (`flexDirection`, `justifyContent`, `alignItems`) utilizing the 8-point gap/margin/padding system.
*   **Shadows:** Utilizes `elevation` on Android and `shadowOpacity`/`shadowOffset` on iOS for Cards.
*   **Interactions:** Will rely on `<Pressable>` or `<TouchableOpacity>` to provide immediate opacity feedback for buttons and cards.
