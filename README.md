# Campus Portal Attendance Demo

React/Vite frontend with an Express API. The API enforces Admin, Teacher, and Student role access and stores sample users, classes, enrollments, attendance, and requests in memory. **There is no database in this version. All server data, demo accounts, and sessions reset when the API process restarts.**

## Run locally

```sh
npm.cmd install
npm.cmd run dev:full
```

The Vite app runs at `http://localhost:5173` and proxies `/api` requests to the Express API at `http://127.0.0.1:3001`. To run them separately, use `npm run server` and `npm run dev` in two terminals.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@demo.school` | `admin123` |
| Teacher | `teacher@demo.school` | `teacher123` |
| Teacher 2 | `teacher2@demo.school` | `teacher123` |
| Student | `student@demo.school` | `student123` |

New teacher and student accounts created in the demo use `teacher123` and `student123` respectively unless a password is supplied.

## Role portals

- **Admin:** manage teachers, students, classes, teacher assignments, and student enrollment; import students from CSV; filter attendance analytics; view the existing sample voting panel.
- **Teacher:** access only assigned classes, review class attendance rates, mark or edit daily attendance, export a CSV report, and review student requests for those classes.
- **Student:** access only their own profile, enrolled classes, attendance history, attendance alerts, and submitted leave/correction requests.

Attendance rates count **Present** and **Late** as attended and exclude **Excused** records from the denominator.

## CSV student import

The header row must contain:

```text
firstName,lastName,email,phone,major,year,gpa,credits,status
```

## Development checks

```sh
npm.cmd run lint
npm.cmd run build
npm.cmd run test:api
```

This is a local demonstration, not production authentication or storage: credentials and seed records are intentionally demo-only, and the in-memory token store is not persistent.
