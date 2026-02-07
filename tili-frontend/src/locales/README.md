# Internationalization (i18n) Guide

## Overview
This app supports 3 languages:
- **English (en)** - Default
- **French (fr)**
- **German (de)**

## How to Use Translations in Components

### 1. Import the useTranslation hook
```tsx
import { useTranslation } from 'react-i18next';
```

### 2. Use translations in your component
```tsx
function MyComponent() {
  const { t } = useTranslation();

  return (
    <div>
      <h1>{t('dashboard.welcome')}</h1>
      <button>{t('common.add')}</button>
      <p>{t('tasks.myTasks')}</p>
    </div>
  );
}
```

### 3. Translation Keys Structure
Translations are organized by category:
- `common.*` - Common words (add, edit, delete, save, etc.)
- `nav.*` - Navigation items
- `dashboard.*` - Dashboard related
- `tasks.*` - Task management
- `projects.*` - Project management
- `team.*` - Team management
- `meetings.*` - Meetings
- `documents.*` - Documents
- `profile.*` - User profile
- `notifications.*` - Notifications
- `auth.*` - Authentication

### 4. Examples

#### Simple translation
```tsx
const { t } = useTranslation();
<Button>{t('common.save')}</Button>
```

#### With variables
```tsx
// In translation file: "welcome": "Welcome, {{name}}!"
<h1>{t('dashboard.welcome', { name: user.firstName })}</h1>
```

#### Pluralization
```tsx
// In translation file: 
// "itemCount": "{{count}} item",
// "itemCount_plural": "{{count}} items"
<p>{t('common.itemCount', { count: items.length })}</p>
```

## Changing Language

Users can change language by clicking the flag icon in the header. The selected language is automatically saved to localStorage.

## Adding New Translations

1. Add the key-value pair to all 3 language files:
   - `src/locales/en.json`
   - `src/locales/fr.json`
   - `src/locales/de.json`

2. Use the new translation key in your component:
```tsx
{t('yourCategory.yourKey')}
```

## Example: Converting Existing Component

### Before (hardcoded text):
```tsx
function TaskList() {
  return (
    <div>
      <h1>My Tasks</h1>
      <button>Add Task</button>
      <p>No data available</p>
    </div>
  );
}
```

### After (with translations):
```tsx
import { useTranslation } from 'react-i18next';

function TaskList() {
  const { t } = useTranslation();
  
  return (
    <div>
      <h1>{t('tasks.myTasks')}</h1>
      <button>{t('tasks.addTask')}</button>
      <p>{t('common.noData')}</p>
    </div>
  );
}
```

## Testing

1. Click the flag icon in the header
2. Select a different language
3. The entire app should update to the selected language
4. Refresh the page - the language should persist

## Current Implementation Status

✅ i18n system configured
✅ 3 languages supported (EN, FR, DE)
✅ Language switcher in header
✅ Language persistence in localStorage
✅ Base translations for common UI elements

🔄 To Do: Update existing components to use translations instead of hardcoded text
