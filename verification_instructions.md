# Verification Instructions

## 1. Verify "One Active Project Per Team" Rule

1.  **Login**: Log in as a Project Manager.
2.  **Create Active Project**:
    *   Go to "Projects".
    *   Create a new project.
    *   Select a Team (e.g., "Team Alpha").
    *   Set Status to "Active".
    *   Click "Create".
    *   **Result**: Project should be created successfully.
3.  **Attempt Second Active Project**:
    *   Create another new project.
    *   Select the **SAME** Team ("Team Alpha").
    *   Set Status to "Active".
    *   Click "Create".
    *   **Result**: You should see an error message: "Impossible de créer le projet : ce chef de projet a déjà un projet actif avec cette équipe."
4.  **Create Non-Active Project**:
    *   Change Status to "Planning".
    *   Click "Create".
    *   **Result**: Project should be created successfully.
5.  **Attempt Update to Active**:
    *   Edit the "Planning" project you just created.
    *   Change Status to "Active".
    *   Click "Save".
    *   **Result**: You should see an error message preventing the update.

## 2. Verify Calendar Integration

1.  **View Calendar**: Go to the "Calendar" tab in your dashboard.
2.  **Check Events**:
    *   Verify that your **Tasks** (red/orange) and **Meetings** (blue/purple) now appear on the calendar.
    *   Verify you can click them to see details.
    *   Verify you cannot delete Tasks/Meetings directly from the calendar (only native events).
