CodeAlpha Tasks-
This repository contains the web development projects completed as part of the CodeAlpha internship program. Each folder represents a standalone full-stack or frontend application built to demonstrate modern web development practices.
---
Repository Structure
```text
codealpha_tasks/
├── storefront/     # E-commerce storefront web application
├── nex-meet/       # Full-stack video conferencing & meeting platform
└── README.md       # Repository overview and documentation
```
---
Projects Overview
1. Storefront (`./storefront`)
A responsive e-commerce web application designed to showcase products and provide a smooth online shopping experience.
Key Features:
Product catalog browsing with clean UI cards and categories
Interactive shopping cart management (add, remove, and update item quantities)
Responsive design tailored for both desktop and mobile viewports
Tech Stack: frontend (HTML, CSS, JS), backend (Node.js, Express), authentication (bcryptjs, express-session), and database (SQLite).
---
2. Nex-Meet (`./nex-meet`)
A full-stack real-time video conferencing and chattting platform split into dedicated `frontend` and `backend` services.
Key Features:
Frontend (`nex-meet/frontend`): Interactive meeting rooms, user interface controls for audio/video, and seamless room creation/joining flows.
Backend (`nex-meet/backend`): Server-side API, real-time signaling/WebSocket connections, and room/session management.
Architecture: Client-server architecture separated into `frontend` and `backend` directories.
---
How to run:
To run any project locally, clone this repository and navigate into the specific project folder:
```bash
git clone https://github.com/Kamran-56/codealpha_tasks.git
cd codealpha_tasks
```
Running Storefront
```bash
cd storefront
# Open index.html in your browser or run your local dev server (e.g., npm install && npm run dev)
```
Running Nex-Meet
```bash
# Terminal 1 - Start the Backend
cd nex-meet/backend
npm install
npm start

# Terminal 2 - Start the Frontend
cd nex-meet/frontend
npm install
npm run dev
```
---
👤 Author
Kamran – GitHub Profile
