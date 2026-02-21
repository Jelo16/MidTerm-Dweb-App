## Packages
recharts | For visualizing academic health trends and study stats
framer-motion | For smooth page transitions and micro-interactions
date-fns | For robust date formatting and calendar calculations
react-day-picker | For calendar interfaces (dependency of Shadcn Calendar)
lucide-react | For beautiful iconography (already in base, but confirming usage)

## Notes
- Tailwind config needs to extend font families for 'Jakarta Sans' (display) and 'Inter' (body).
- Replit Auth is used; Login page should redirect to /api/login.
- AI endpoints (analyze assignment, generate exam) are async; UI needs skeleton states.
- File upload is mocked for now as per instructions.
